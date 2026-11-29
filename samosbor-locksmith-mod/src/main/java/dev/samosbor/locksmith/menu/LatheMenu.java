package dev.samosbor.locksmith.menu;

import dev.samosbor.locksmith.blockentity.LatheBlockEntity;
import dev.samosbor.locksmith.order.LocksmithSavedData;
import dev.samosbor.locksmith.order.OrderType;
import dev.samosbor.locksmith.order.PlayerOrderState;
import dev.samosbor.locksmith.registry.ModBlocks;
import dev.samosbor.locksmith.registry.ModMenus;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.ContainerData;
import net.minecraft.world.inventory.ContainerLevelAccess;
import net.minecraft.world.inventory.SimpleContainerData;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;
import org.jetbrains.annotations.Nullable;

public class LatheMenu extends AbstractContainerMenu {
    public static final int UI_NO_ORDER = 0;
    public static final int UI_READY = 1;
    public static final int UI_WORKING = 2;
    public static final int UI_TAKE_OUTPUT = 3;
    public static final int UI_ALREADY_CRAFTED = 4;

    @Nullable
    private final LatheBlockEntity blockEntity;
    private final ContainerLevelAccess levelAccess;
    private final ContainerData data;

    public LatheMenu(int containerId, Inventory playerInv, FriendlyByteBuf extraData) {
        this(containerId, playerInv, resolveBlockEntity(playerInv, extraData), new SimpleContainerData(4));
    }

    public LatheMenu(int containerId, Inventory playerInv, @Nullable LatheBlockEntity blockEntity) {
        this(containerId, playerInv, blockEntity, createServerData(playerInv.player, blockEntity));
    }

    private LatheMenu(int containerId, Inventory playerInv,
                      @Nullable LatheBlockEntity blockEntity, ContainerData data) {
        super(ModMenus.LATHE_MENU.get(), containerId);
        this.blockEntity = blockEntity;
        this.data = data;
        this.levelAccess = (blockEntity != null && blockEntity.getLevel() != null)
                ? ContainerLevelAccess.create(blockEntity.getLevel(), blockEntity.getBlockPos())
                : ContainerLevelAccess.NULL;

        Container output = blockEntity != null ? blockEntity.getOutputContainer() : new SimpleContainer(1);

        // Слот 0 — выдача готового изделия (только забрать)
        this.addSlot(new Slot(output, 0, 145, 39) {
            @Override
            public boolean mayPlace(ItemStack stack) {
                return false;
            }
        });

        // Слоты 1..27 — основной инвентарь игрока (3x9)
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(playerInv, col + row * 9 + 9, 8 + col * 18, 92 + row * 18));
            }
        }

        // Слоты 28..36 — панель быстрого доступа (1x9)
        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(playerInv, col, 8 + col * 18, 150));
        }

        this.addDataSlots(this.data);
    }

    @Nullable
    private static LatheBlockEntity resolveBlockEntity(Inventory playerInv, FriendlyByteBuf extraData) {
        if (playerInv.player.level() == null) {
            return null;
        }
        BlockEntity be = playerInv.player.level().getBlockEntity(extraData.readBlockPos());
        return be instanceof LatheBlockEntity lathe ? lathe : null;
    }

    private static ContainerData createServerData(Player player, @Nullable LatheBlockEntity be) {
        return new ContainerData() {
            @Override
            public int get(int index) {
                if (be == null) {
                    return 0;
                }
                return switch (index) {
                    case 0 -> be.getProgress();
                    case 1 -> LatheBlockEntity.WORK_TIME_TICKS;
                    case 2 -> resolveOrderIndex(player, be);
                    case 3 -> resolveUiState(player, be);
                    default -> 0;
                };
            }

            @Override
            public void set(int index, int value) {
            }

            @Override
            public int getCount() {
                return 4;
            }
        };
    }

    private static int resolveOrderIndex(Player player, LatheBlockEntity be) {
        if (be.isWorking() && be.getWorkingOrder() != null) {
            return be.getWorkingOrder().ordinal();
        }
        if (player instanceof ServerPlayer sp) {
            PlayerOrderState state = LocksmithSavedData.get(sp.server).getOrCreatePlayer(sp.getUUID());
            if (state.hasActiveOrder() && state.getActiveOrder() != null) {
                return state.getActiveOrder().ordinal();
            }
        }
        return -1;
    }

    private static int resolveUiState(Player player, LatheBlockEntity be) {
        if (!be.getOutputContainer().getItem(0).isEmpty()) {
            return UI_TAKE_OUTPUT;
        }
        if (be.isWorking()) {
            return UI_WORKING;
        }
        if (player instanceof ServerPlayer sp) {
            PlayerOrderState state = LocksmithSavedData.get(sp.server).getOrCreatePlayer(sp.getUUID());
            if (!state.hasActiveOrder() || state.getActiveOrder() == null) {
                return UI_NO_ORDER;
            }
            if (state.isCraftedForActiveTicket()) {
                return UI_ALREADY_CRAFTED;
            }
            return UI_READY;
        }
        return UI_NO_ORDER;
    }

    @Override
    public boolean clickMenuButton(Player player, int id) {
        if (id == 0 && player instanceof ServerPlayer sp && blockEntity != null) {
            return blockEntity.tryStartWork(sp);
        }
        return false;
    }

    public int getProgress() {
        return data.get(0);
    }

    public int getMaxProgress() {
        int m = data.get(1);
        return m <= 0 ? LatheBlockEntity.WORK_TIME_TICKS : m;
    }

    @Nullable
    public OrderType getDisplayedOrder() {
        return OrderType.byIndex(data.get(2));
    }

    public int getUiState() {
        return data.get(3);
    }

    public int getScaledProgress(int barWidth) {
        int p = getProgress();
        int m = getMaxProgress();
        if (p <= 0 || m <= 0) {
            return 0;
        }
        return Math.min(barWidth, (p * barWidth) / m);
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        Slot slot = this.slots.get(index);
        if (slot == null || !slot.hasItem()) {
            return ItemStack.EMPTY;
        }

        ItemStack stackInSlot = slot.getItem();
        ItemStack copy = stackInSlot.copy();

        if (index == 0) {
            if (!this.moveItemStackTo(stackInSlot, 1, 37, true)) {
                return ItemStack.EMPTY;
            }
            slot.onQuickCraft(stackInSlot, copy);
        } else if (index >= 1 && index < 28) {
            if (!this.moveItemStackTo(stackInSlot, 28, 37, false)) {
                return ItemStack.EMPTY;
            }
        } else if (index >= 28 && index < 37) {
            if (!this.moveItemStackTo(stackInSlot, 1, 28, false)) {
                return ItemStack.EMPTY;
            }
        }

        if (stackInSlot.isEmpty()) {
            slot.setByPlayer(ItemStack.EMPTY);
        } else {
            slot.setChanged();
        }

        if (stackInSlot.getCount() == copy.getCount()) {
            return ItemStack.EMPTY;
        }
        slot.onTake(player, stackInSlot);
        return copy;
    }

    @Override
    public boolean stillValid(Player player) {
        return stillValid(this.levelAccess, player, ModBlocks.LATHE.get());
    }
}
