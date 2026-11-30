package dev.station.schedule.network;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.blockentity.StationBoardBlockEntity;
import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.registry.ModItems;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class ServerboundSaveBoardSchedulePacket {
    private final BlockPos masterPos;
    private final BoardScheduleData scheduleData;

    public ServerboundSaveBoardSchedulePacket(BlockPos masterPos, BoardScheduleData scheduleData) {
        this.masterPos = masterPos;
        this.scheduleData = scheduleData;
    }

    public static void encode(ServerboundSaveBoardSchedulePacket pkt, FriendlyByteBuf buf) {
        buf.writeBlockPos(pkt.masterPos);
        pkt.scheduleData.writeToBuf(buf);
    }

    public static ServerboundSaveBoardSchedulePacket decode(FriendlyByteBuf buf) {
        BlockPos pos = buf.readBlockPos();
        BoardScheduleData data = BoardScheduleData.readFromBuf(buf);
        return new ServerboundSaveBoardSchedulePacket(pos, data);
    }

    public static void handle(ServerboundSaveBoardSchedulePacket pkt, Supplier<NetworkEvent.Context> ctxSupplier) {
        NetworkEvent.Context ctx = ctxSupplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer sender = ctx.getSender();
            if (sender == null || sender.isSpectator()) {
                return;
            }
            boolean hasRemote = sender.getMainHandItem().is(ModItems.SCHEDULE_REMOTE.get())
                    || sender.getOffhandItem().is(ModItems.SCHEDULE_REMOTE.get());
            if (!hasRemote) {
                return;
            }
            Level level = sender.level();
            if (!level.isLoaded(pkt.masterPos)) {
                return;
            }
            if (sender.distanceToSqr(Vec3.atCenterOf(pkt.masterPos)) > ScheduleConstants.MAX_INTERACT_DIST_SQR) {
                return;
            }
            BlockEntity be = level.getBlockEntity(pkt.masterPos);
            if (!(be instanceof StationBoardBlockEntity boardBe)) {
                return;
            }

            boardBe.setScheduleData(pkt.scheduleData);
            level.playSound(null, pkt.masterPos, SoundEvents.LEVER_CLICK, SoundSource.BLOCKS, 0.45F, 1.35F);
            sender.displayClientMessage(
                    Component.translatable("message.station_schedule.saved").withStyle(ChatFormatting.GREEN),
                    true
            );
        });
        ctx.setPacketHandled(true);
    }
}
