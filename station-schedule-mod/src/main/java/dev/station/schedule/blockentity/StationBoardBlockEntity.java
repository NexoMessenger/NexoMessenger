package dev.station.schedule.blockentity;

import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.registry.ModBlockEntities;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import org.jetbrains.annotations.Nullable;

/**
 * Блок-сущность главного блока (part_x = 0, part_y = 0) вокзального табло.
 * Хранит верхнюю строку и 7 строк расписания в мире и синхронизирует их с клиентом.
 */
public class StationBoardBlockEntity extends BlockEntity {
    private BoardScheduleData scheduleData = BoardScheduleData.createDefault();

    public StationBoardBlockEntity(BlockPos pos, BlockState state) {
        super(ModBlockEntities.SCHEDULE_BOARD_BE.get(), pos, state);
    }

    public BoardScheduleData getScheduleData() {
        return scheduleData;
    }

    public void setScheduleData(BoardScheduleData newData) {
        this.scheduleData = (newData != null) ? newData : BoardScheduleData.createDefault();
        setChanged();
        if (level != null && !level.isClientSide) {
            level.sendBlockUpdated(worldPosition, getBlockState(), getBlockState(), Block.UPDATE_ALL);
        }
    }

    @Override
    protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag);
        scheduleData.saveToTag(tag);
    }

    @Override
    public void load(CompoundTag tag) {
        super.load(tag);
        this.scheduleData = BoardScheduleData.loadFromTag(tag);
    }

    @Override
    public CompoundTag getUpdateTag() {
        CompoundTag tag = new CompoundTag();
        scheduleData.saveToTag(tag);
        return tag;
    }

    @Override
    public void handleUpdateTag(CompoundTag tag) {
        this.scheduleData = BoardScheduleData.loadFromTag(tag);
    }

    @Nullable
    @Override
    public Packet<ClientGamePacketListener> getUpdatePacket() {
        return ClientboundBlockEntityDataPacket.create(this);
    }

    @Override
    public AABB getRenderBoundingBox() {
        return new AABB(
                worldPosition.getX() - 4.5D,
                worldPosition.getY() - 1.0D,
                worldPosition.getZ() - 4.5D,
                worldPosition.getX() + 5.5D,
                worldPosition.getY() + 4.0D,
                worldPosition.getZ() + 5.5D
        );
    }
}
