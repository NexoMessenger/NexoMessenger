package dev.station.schedule.network;

import dev.station.schedule.client.ClientPacketHandler;
import dev.station.schedule.data.BoardScheduleData;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class ClientboundOpenBoardScreenPacket {
    private final BlockPos masterPos;
    private final BoardScheduleData scheduleData;

    public ClientboundOpenBoardScreenPacket(BlockPos masterPos, BoardScheduleData scheduleData) {
        this.masterPos = masterPos;
        this.scheduleData = scheduleData;
    }

    public static void encode(ClientboundOpenBoardScreenPacket pkt, FriendlyByteBuf buf) {
        buf.writeBlockPos(pkt.masterPos);
        pkt.scheduleData.writeToBuf(buf);
    }

    public static ClientboundOpenBoardScreenPacket decode(FriendlyByteBuf buf) {
        BlockPos pos = buf.readBlockPos();
        BoardScheduleData data = BoardScheduleData.readFromBuf(buf);
        return new ClientboundOpenBoardScreenPacket(pos, data);
    }

    public static void handle(ClientboundOpenBoardScreenPacket pkt, Supplier<NetworkEvent.Context> ctxSupplier) {
        NetworkEvent.Context ctx = ctxSupplier.get();
        ctx.enqueueWork(() -> DistExecutor.unsafeRunWhenOn(
                Dist.CLIENT,
                () -> () -> ClientPacketHandler.openBoardScreen(pkt.masterPos, pkt.scheduleData)
        ));
        ctx.setPacketHandled(true);
    }
}
