package dev.stationbuilder;

import java.util.Map;
import java.util.function.Supplier;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.phys.AABB;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;

public final class Network {
    private static final String VERSION="2";
    public static final SimpleChannel CHANNEL=NetworkRegistry.newSimpleChannel(new ResourceLocation(StationBuilder.ID,"main"), () -> VERSION, VERSION::equals, VERSION::equals);
    public static void register() { CHANNEL.registerMessage(0, Place.class, Place::encode, Place::decode, Place::handle); }
    public record Place(BlockPos pos, int rotation, int style) {
        public static void encode(Place p, FriendlyByteBuf b) { b.writeBlockPos(p.pos); b.writeByte(p.rotation); b.writeByte(p.style); }
        public static Place decode(FriendlyByteBuf b) { return new Place(b.readBlockPos(),b.readUnsignedByte(),b.readUnsignedByte()); }
        public static void handle(Place p, Supplier<NetworkEvent.Context> supplier) {
            var ctx=supplier.get(); ctx.enqueueWork(() -> build(ctx.getSender(), p)); ctx.setPacketHandled(true);
        }
    }
    private static void say(ServerPlayer p,String message) { p.displayClientMessage(Component.literal(message),false); }
    private static void build(ServerPlayer player, Place request) {
        if (player==null) return;
        if (!player.isCreative() || !(player.getMainHandItem().is(StationBuilder.TOOL.get()) || player.getOffhandItem().is(StationBuilder.TOOL.get()))) {
            say(player,"Строить может только игрок в творческом режиме с предметом в руке."); return;
        }
        if (request.rotation>3 || request.style>StructurePlan.TERMINAL || request.pos.distToCenterSqr(player.position())>64) { say(player,"Слишком далеко или неверные параметры."); return; }
        var level=player.serverLevel();
        // The packet cannot place the anchor in mid-air or outside the player's reach.
        BlockPos below=request.pos.below();
        if (!level.hasChunkAt(below) || level.getBlockState(below).isAir() || !level.mayInteract(player,below)) { say(player,"Наведитесь на существующий блок рядом с вами."); return; }
        Map<BlockPos,StructurePlan.Material> plan=StructurePlan.create(request.pos,request.rotation,request.style);
        int minX=Integer.MAX_VALUE,minY=Integer.MAX_VALUE,minZ=Integer.MAX_VALUE,maxX=Integer.MIN_VALUE,maxY=Integer.MIN_VALUE,maxZ=Integer.MIN_VALUE;
        for(BlockPos pos : plan.keySet()) {
            minX=Math.min(minX,pos.getX()); minY=Math.min(minY,pos.getY()); minZ=Math.min(minZ,pos.getZ());
            maxX=Math.max(maxX,pos.getX()); maxY=Math.max(maxY,pos.getY()); maxZ=Math.max(maxZ,pos.getZ());
        }
        AABB bounds=new AABB(minX,minY,minZ,maxX+1,maxY+1,maxZ+1);
        var living=level.getEntitiesOfClass(LivingEntity.class,bounds);
        for (BlockPos pos : plan.keySet()) {
            if (level.isOutsideBuildHeight(pos) || !level.getWorldBorder().isWithinBounds(pos) || !level.hasChunkAt(pos)) { say(player,"Не хватает загруженных чанков или места по высоте. Увеличь дальность прогрузки."); return; }
            if (!level.mayInteract(player,pos) || !level.getBlockState(pos).isAir()) { say(player,"Место занято или защищено: " + pos.toShortString() + ". Постройка отменена, блоки не удалены."); return; }
            AABB cell=new AABB(pos);
            for (LivingEntity entity : living) if (entity.getBoundingBox().intersects(cell)) { say(player,"Игрок или существо находится внутри будущих блоков. Отойди от макета."); return; }
        }
        for (var entry : plan.entrySet()) level.setBlock(entry.getKey(), StructurePlan.state(entry.getValue(),request.style,request.rotation), 3);
        say(player, request.style==StructurePlan.TERMINAL || request.style<=1 ? "Постройка готова! Рельсы нужно установить отдельно." : "Дом построен! Лифты пока не установлены.");
    }
}
