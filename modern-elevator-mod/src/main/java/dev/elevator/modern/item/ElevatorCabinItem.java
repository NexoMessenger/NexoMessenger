package dev.elevator.modern.item;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.block.ElevatorGeometry;
import dev.elevator.modern.block.ElevatorPortalBlock;
import dev.elevator.modern.block.ElevatorShaftHelper;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.jetbrains.annotations.Nullable;

import java.util.List;

public class ElevatorCabinItem extends Item {
    public ElevatorCabinItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level level = context.getLevel();
        BlockPos clickedPos = context.getClickedPos();
        Player player = context.getPlayer();
        BlockState clickedState = level.getBlockState(clickedPos);

        // Самый удобный способ: клик ПКМ прямо по установленному порталу лифта (снаружи или изнутри)
        BlockPos portalPartPos = findNearbyPortalPart(level, clickedPos);
        if (portalPartPos == null) {
            if (!level.isClientSide && player != null) {
                player.displayClientMessage(
                        Component.translatable("message.modern_elevator.place_on_portal"), true);
            }
            return InteractionResult.FAIL;
        }

        BlockState portalState = level.getBlockState(portalPartPos);
        Direction facing = portalState.getValue(ElevatorPortalBlock.FACING);
        BlockPos masterPos = ElevatorGeometry.getPortalMasterPos(
                portalPartPos,
                facing,
                portalState.getValue(ElevatorPortalBlock.PART_X),
                portalState.getValue(ElevatorPortalBlock.PART_Y)
        );
        double[] shaftXZ = ElevatorGeometry.getShaftCenterXZ(masterPos, facing);

        if (ElevatorShaftHelper.findCabinInShaft(level, shaftXZ[0], shaftXZ[1]) != null) {
            if (!level.isClientSide && player != null) {
                player.displayClientMessage(
                        Component.translatable("message.modern_elevator.cabin_already_exists"), true);
            }
            return InteractionResult.FAIL;
        }

        if (!level.isClientSide) {
            ElevatorCabinEntity cabin = ModernElevatorMod.ELEVATOR_CABIN_ENTITY.get().create(level);
            if (cabin == null) {
                return InteractionResult.FAIL;
            }
            cabin.initializeAtFloor(shaftXZ[0], masterPos.getY(), shaftXZ[1], facing);
            level.addFreshEntity(cabin);
            level.playSound(null, masterPos, SoundEvents.NETHERITE_BLOCK_PLACE, SoundSource.BLOCKS, 0.9F, 1.05F);
            level.playSound(null, masterPos, SoundEvents.NOTE_BLOCK_CHIME.value(), SoundSource.BLOCKS, 0.7F, 1.35F);

            if (player == null || !player.getAbilities().instabuild) {
                context.getItemInHand().shrink(1);
            }
            if (player != null) {
                player.displayClientMessage(
                        Component.translatable("message.modern_elevator.cabin_installed"), true);
            }
        }

        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    @Nullable
    private static BlockPos findNearbyPortalPart(Level level, BlockPos origin) {
        if (level.getBlockState(origin).getBlock() instanceof ElevatorPortalBlock) {
            return origin;
        }
        // Если игрок кликнул по полу или рельсу в шахте рядом с порталом — автоматически находим этот портал
        for (int dy = -1; dy <= 2; dy++) {
            for (int dx = -2; dx <= 2; dx++) {
                for (int dz = -2; dz <= 2; dz++) {
                    BlockPos check = origin.offset(dx, dy, dz);
                    if (level.getBlockState(check).getBlock() instanceof ElevatorPortalBlock) {
                        return check;
                    }
                }
            }
        }
        return null;
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.translatable("tooltip.modern_elevator.cabin_1").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.translatable("tooltip.modern_elevator.cabin_2").withStyle(ChatFormatting.DARK_AQUA));
    }
}
