package dev.samosbor.locksmith.blockentity;

import dev.samosbor.locksmith.LocksmithConstants;
import dev.samosbor.locksmith.menu.LatheMenu;
import dev.samosbor.locksmith.order.LocksmithSavedData;
import dev.samosbor.locksmith.order.OrderType;
import dev.samosbor.locksmith.order.PlayerOrderState;
import dev.samosbor.locksmith.registry.ModBlockEntities;
import dev.samosbor.locksmith.registry.ModSounds;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.Containers;
import net.minecraft.world.MenuProvider;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import org.jetbrains.annotations.Nullable;

import java.util.UUID;

/**
 * Блок-сущность слесарного токарного станка.
 * Время изготовления ровно 7 секунд (140 игровых тактов).
 * Звук проигрывается ТОЛЬКО во время работы станка (без звуков при нажатии кнопки и завершении).
 */
public class LatheBlockEntity extends BlockEntity implements MenuProvider {
    public static final int WORK_TIME_TICKS = LocksmithConstants.WORK_TIME_TICKS; // 7 секунд * 20 тактов

    private final SimpleContainer outputContainer = new SimpleContainer(1) {
        @Override
        public void setChanged() {
            super.setChanged();
            LatheBlockEntity.this.setChanged();
        }
    };

    private boolean working = false;
    private int progress = 0;
    private String workingOrderId = "";
    private long workingTicketId = 0L;
    @Nullable
    private UUID workerUuid = null;

    public LatheBlockEntity(BlockPos pos, BlockState state) {
        super(ModBlockEntities.LATHE_BE.get(), pos, state);
    }

    public SimpleContainer getOutputContainer() {
        return outputContainer;
    }

    public boolean isWorking() {
        return working;
    }

    public int getProgress() {
        return progress;
    }

    @Nullable
    public OrderType getWorkingOrder() {
        return OrderType.byId(workingOrderId);
    }

    public void dropContents(Level level, BlockPos pos) {
        Containers.dropContents(level, pos, outputContainer);
    }

    /**
     * Запускает 7-секундную обработку на станке по активному заказу игрока.
     */
    public boolean tryStartWork(ServerPlayer player) {
        if (working || !outputContainer.getItem(0).isEmpty()) {
            return false;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState orderState = saved.getOrCreatePlayer(player.getUUID());
        if (!orderState.hasActiveOrder() || orderState.getActiveOrder() == null) {
            return false;
        }
        if (orderState.isCraftedForActiveTicket()) {
            return false;
        }

        OrderType activeType = orderState.getActiveOrder();
        this.working = true;
        this.progress = 0;
        this.workingOrderId = activeType.id();
        this.workingTicketId = orderState.getActiveTicketId();
        this.workerUuid = player.getUUID();

        setChanged();
        if (level != null) {
            level.sendBlockUpdated(worldPosition, getBlockState(), getBlockState(), Block.UPDATE_ALL);
        }
        return true;
    }

    public static void serverTick(Level level, BlockPos pos, BlockState state, LatheBlockEntity be) {
        if (!be.working || !(level instanceof ServerLevel serverLevel)) {
            return;
        }
        if (!be.outputContainer.getItem(0).isEmpty()) {
            return;
        }

        // Звук воспроизводится ТОЛЬКО во время работы станка (7 импульсов по 1 секунде = ровно 7 секунд).
        if (be.progress % 20 == 0 && be.progress < WORK_TIME_TICKS) {
            float pitch = 0.98F + level.random.nextFloat() * 0.04F;
            level.playSound(null, pos, ModSounds.LATHE_WORK.get(), SoundSource.BLOCKS, 0.90F, pitch);
        }

        be.progress++;

        if (be.progress >= WORK_TIME_TICKS) {
            OrderType type = OrderType.byId(be.workingOrderId);
            if (type != null && be.workerUuid != null && be.workingTicketId > 0L) {
                LocksmithSavedData saved = LocksmithSavedData.get(serverLevel.getServer());
                PlayerOrderState pState = saved.getOrCreatePlayer(be.workerUuid);

                // Проверяем, что наряд всё ещё активен и изделие по нему ещё не выпускалось
                if (pState.hasActiveOrder()
                        && pState.getActiveTicketId() == be.workingTicketId
                        && !pState.isCraftedForActiveTicket()) {
                    ItemStack product = type.createCraftedStack(be.workingTicketId);
                    be.outputContainer.setItem(0, product);
                    pState.setCraftedForActiveTicket(true);
                    saved.setDirty();
                }
            }

            be.working = false;
            be.progress = 0;
            be.workingOrderId = "";
            be.workingTicketId = 0L;
            be.setChanged();
            level.sendBlockUpdated(pos, state, state, Block.UPDATE_ALL);
        } else if (be.progress % 10 == 0) {
            be.setChanged();
        }
    }

    public static void clientTick(Level level, BlockPos pos, BlockState state, LatheBlockEntity be) {
        if (be.working && level.random.nextInt(4) == 0) {
            double cx = pos.getX() + 0.5D + (level.random.nextDouble() - 0.5D) * 0.25D;
            double cy = pos.getY() + 1.12D;
            double cz = pos.getZ() + 0.5D + (level.random.nextDouble() - 0.5D) * 0.25D;
            level.addParticle(ParticleTypes.CRIT, cx, cy, cz,
                    (level.random.nextDouble() - 0.5D) * 0.05D,
                    0.04D,
                    (level.random.nextDouble() - 0.5D) * 0.05D);
        }
    }

    @Override
    protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag);
        tag.putBoolean("Working", working);
        tag.putInt("Progress", progress);
        tag.putString("WorkingOrderId", workingOrderId);
        tag.putLong("WorkingTicketId", workingTicketId);
        if (workerUuid != null) {
            tag.putUUID("WorkerUuid", workerUuid);
        }
        ItemStack out = outputContainer.getItem(0);
        if (!out.isEmpty()) {
            CompoundTag itemTag = new CompoundTag();
            out.save(itemTag);
            tag.put("OutputItem", itemTag);
        }
    }

    @Override
    public void load(CompoundTag tag) {
        super.load(tag);
        this.working = tag.getBoolean("Working");
        this.progress = tag.getInt("Progress");
        this.workingOrderId = tag.getString("WorkingOrderId");
        this.workingTicketId = tag.getLong("WorkingTicketId");
        this.workerUuid = tag.hasUUID("WorkerUuid") ? tag.getUUID("WorkerUuid") : null;
        if (tag.contains("OutputItem")) {
            outputContainer.setItem(0, ItemStack.of(tag.getCompound("OutputItem")));
        } else {
            outputContainer.setItem(0, ItemStack.EMPTY);
        }
    }

    @Override
    public CompoundTag getUpdateTag() {
        CompoundTag tag = new CompoundTag();
        tag.putBoolean("Working", working);
        return tag;
    }

    @Override
    public void handleUpdateTag(CompoundTag tag) {
        this.working = tag.getBoolean("Working");
    }

    @Nullable
    @Override
    public Packet<ClientGamePacketListener> getUpdatePacket() {
        return ClientboundBlockEntityDataPacket.create(this);
    }

    @Override
    public Component getDisplayName() {
        return Component.translatable("container.samosbor_locksmith.lathe");
    }

    @Nullable
    @Override
    public AbstractContainerMenu createMenu(int containerId, Inventory playerInv, Player player) {
        return new LatheMenu(containerId, playerInv, this);
    }
}
