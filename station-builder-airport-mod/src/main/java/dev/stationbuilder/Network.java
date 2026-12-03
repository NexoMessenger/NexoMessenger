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
    private static final String VERSION="3";
    public static final SimpleChannel CHANNEL=NetworkRegistry.newSimpleChannel(new ResourceLocation(StationBuilder.ID,"main"), () -> VERSION, VERSION::equals, VERSION::equals);
    public static void register() { CHANNEL.registerMessage(0, Place.class, Place::encode, Place::decode, Place::handle); }
    public record Place(BlockPos pos, int rotation, int style) {
        public static void encode(Place p, FriendlyByteBuf b) { b.writeBlockPos(p.pos); b.writeByte(p.rotation); b.writeByte(p.style); }
        public static Place decode(FriendlyByteBuf b) { return new Place(b.readBlockPos(),b.readUnsignedByte(),b.readUnsignedByte()); }
        public static void handle(Place p, Supplier<NetworkEvent.Context> supplier) {
            var ctx=supplier.get(); ctx.enqueueWork(() -> build(ctx.getSender(), p)); ctx.setPacketHandled(true);
        }
    }
    private static void say(ServerPlayer p,String message) {
        p.displayClientMessage(Component.literal(message),false);
        if (!(message.startsWith("Постройка готова") || message.startsWith("Дом построен")))
            com.mojang.logging.LogUtils.getLogger().warn("Builder preflight blocked: {}",message);
    }
    static void build(ServerPlayer player, Place request) {
        if (player==null) return;
        if (!player.isCreative() || !(player.getMainHandItem().is(StationBuilder.TOOL.get()) || player.getOffhandItem().is(StationBuilder.TOOL.get()))) {
            say(player,"Строить может только игрок в творческом режиме с предметом в руке."); return;
        }
        if (request.rotation>3 || request.style>StructurePlan.AIRPORT || request.pos.distToCenterSqr(player.position())>64) { say(player,"Слишком далеко или неверные параметры."); return; }
        var level=player.serverLevel();
        // The packet cannot place the anchor in mid-air or outside the player's reach.
        BlockPos below=request.pos.below();
        if (!level.hasChunkAt(below) || level.getBlockState(below).isAir() || !level.mayInteract(player,below)) { say(player,"Наведитесь на существующий блок рядом с вами."); return; }
        if (request.style==StructurePlan.FACTORY && !BlueprintPlan.factoryModAvailable()) {
            say(player,"Для завода нужна версия слесарного мода с конвейером (1.1.0)."); return;
        }
        if (request.style==StructurePlan.AIRPORT && !BlueprintPlan.airportModAvailable()) {
            say(player,"Для аэропорта нужен отдельный мод багажных лент."); return;
        }
        // Explicitly require the ENTIRE basement volume to be empty. The old
        // builder only checks future block positions and would silently leave
        // earth inside an underground room; never excavate or delete blocks.
        if (request.style==StructurePlan.AIRPORT) {
            for(int x=5;x<=105;x++) for(int y=-6;y<=-1;y++) for(int z=18;z<=58;z++) {
                BlockPos p=StationPlan.rotate(request.pos,x,y,z,request.rotation);
                if(level.isOutsideBuildHeight(p) || !level.hasChunkAt(p) || !level.getWorldBorder().isWithinBounds(p) || !level.mayInteract(player,p) || !level.getBlockState(p).isAir()) {
                    say(player,"Подземный объём занят или не загружен: " + p.toShortString() + ". Подготовь пустое помещение; блоки не удалены."); return;
                }
            }
            // The staircase approaches the basement from outside the main
            // excavation. Its headroom must also be empty, not buried in soil.
            for(int x=99;x<=101;x++) for(int z=57;z<=68;z++) {
                int stepY=-Math.min(6,(68-z)/2);
                for(int dy=1;dy<=2;dy++) {
                    BlockPos p=StationPlan.rotate(request.pos,x,stepY+dy,z,request.rotation);
                    if(level.isOutsideBuildHeight(p) || !level.hasChunkAt(p) || !level.getWorldBorder().isWithinBounds(p) || !level.mayInteract(player,p) || !level.getBlockState(p).isAir()) {
                        say(player,"Проход к подземному складу занят: " + p.toShortString() + ". Блоки не удалены."); return;
                    }
                }
            }
            BlockPos a=StationPlan.rotate(request.pos,5,-6,18,request.rotation), b=StationPlan.rotate(request.pos,105,-1,58,request.rotation);
            AABB room=new AABB(Math.min(a.getX(),b.getX()),Math.min(a.getY(),b.getY()),Math.min(a.getZ(),b.getZ()),Math.max(a.getX(),b.getX())+1,Math.max(a.getY(),b.getY())+1,Math.max(a.getZ(),b.getZ())+1);
            if(!level.getEntitiesOfClass(LivingEntity.class,room).isEmpty()) { say(player,"В подземном помещении есть игрок или существо. Постройка отменена."); return; }
            BlockPos sa=StationPlan.rotate(request.pos,99,-6,57,request.rotation), sb=StationPlan.rotate(request.pos,101,2,68,request.rotation);
            AABB stairs=new AABB(Math.min(sa.getX(),sb.getX()),Math.min(sa.getY(),sb.getY()),Math.min(sa.getZ(),sb.getZ()),Math.max(sa.getX(),sb.getX())+1,Math.max(sa.getY(),sb.getY())+1,Math.max(sa.getZ(),sb.getZ())+1);
            if(!level.getEntitiesOfClass(LivingEntity.class,stairs).isEmpty()) { say(player,"На подземной лестнице есть игрок или существо. Постройка отменена."); return; }
        }
        Map<BlockPos,net.minecraft.world.level.block.state.BlockState> plan=StructurePlan.blocks(request.pos,request.rotation,request.style);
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
        // First install all states bottom-up without intermediate neighbour physics:
        // two-block doors and beds cannot be torn apart halfway through placement.
        var ordered=new java.util.ArrayList<>(plan.entrySet());
        ordered.sort(java.util.Comparator.comparingInt(e->e.getKey().getY()));
        for (var entry : ordered) level.setBlock(entry.getKey(), entry.getValue(), 2);
        say(player, request.style==StructurePlan.TERMINAL || request.style<=1 ? "Постройка готова! Рельсы нужно установить отдельно." : request.style==StructurePlan.GREEN ? "Дом построен! Шахты пустые, лифты не установлены." : "Постройка готова!");
    }
}
