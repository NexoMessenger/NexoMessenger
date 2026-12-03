package dev.stationbuilder;

import java.util.Map;
import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RegisterKeyMappingsEvent;
import net.minecraftforge.client.event.RenderLevelStageEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.lwjgl.glfw.GLFW;

@Mod.EventBusSubscriber(modid=StationBuilder.ID,value=Dist.CLIENT,bus=Mod.EventBusSubscriber.Bus.FORGE)
public final class ClientState {
    private static int style=-1, rotation=0;
    private static BlockPos cachedPos;
    private static int cachedRotation=-1, cachedStyle=-1;
    private static Map<BlockPos,net.minecraft.world.level.block.state.BlockState> cachedPlan;
    private static final KeyMapping ROTATE = new KeyMapping("key.station_builder.rotate", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_R, "key.categories.station_builder");
    private static final KeyMapping CANCEL = new KeyMapping("key.station_builder.cancel", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_X, "key.categories.station_builder");
    @Mod.EventBusSubscriber(modid=StationBuilder.ID,value=Dist.CLIENT,bus=Mod.EventBusSubscriber.Bus.MOD)
    public static final class Keys { @SubscribeEvent public static void register(RegisterKeyMappingsEvent e) { e.register(ROTATE); e.register(CANCEL); } }
    public static void select(int s) { style=s; rotation=0; cachedPlan=null; Minecraft.getInstance().setScreen(null); hint("Каркас частичный: R — повернуть, ПКМ — построить, X — отменить."); }
    public static void openOrHint() { if(style<0) Minecraft.getInstance().setScreen(new StationScreen()); else hint("Каркас частичный: R — повернуть, ПКМ — построить, X — отменить."); }
    public static void click(BlockPos pos) {
        if(style<0) { Minecraft.getInstance().setScreen(new StationScreen()); return; }
        Network.CHANNEL.sendToServer(new Network.Place(pos,rotation,style));
    }
    private static void hint(String text) { var p=Minecraft.getInstance().player; if(p!=null) p.displayClientMessage(Component.literal(text),true); }
    private static boolean holding() { var p=Minecraft.getInstance().player; return p!=null && (p.getMainHandItem().is(StationBuilder.TOOL.get()) || p.getOffhandItem().is(StationBuilder.TOOL.get())); }
    @SubscribeEvent public static void tick(TickEvent.ClientTickEvent event) {
        if(event.phase!=TickEvent.Phase.END) return;
        while (ROTATE.consumeClick()) if(style>=0 && holding() && Minecraft.getInstance().screen==null) { rotation=(rotation+1)%4; hint("Поворот: " + (rotation*90) + "°. ПКМ — построить, X — отменить."); }
        while (CANCEL.consumeClick()) if(style>=0 && holding()) { style=-1; cachedPlan=null; hint("Макет отменён. ПКМ откроет выбор станции."); }
    }
    @SubscribeEvent public static void render(RenderLevelStageEvent event) {
        if(event.getStage()!=RenderLevelStageEvent.Stage.AFTER_PARTICLES || style<0 || !holding()) return;
        var mc=Minecraft.getInstance();
        if (!(mc.hitResult instanceof BlockHitResult hit) || hit.getType()!=HitResult.Type.BLOCK) return;
        BlockPos origin=hit.getBlockPos().above();
        if (!origin.equals(cachedPos) || rotation!=cachedRotation || style!=cachedStyle) {
            cachedPos=origin;cachedRotation=rotation;cachedStyle=style;cachedPlan=StructurePlan.blocks(origin,rotation,style);
        }
        PoseStack pose=event.getPoseStack(); var camera=event.getCamera().getPosition();
        pose.pushPose();pose.translate(-camera.x,-camera.y,-camera.z);
        var buffer=mc.renderBuffers().bufferSource(); VertexConsumer lines=buffer.getBuffer(RenderType.lines());
        int index=0; int stride=Math.max(1, (cachedPlan.size()+6999)/7000);
        for (var entry : cachedPlan.entrySet()) {
            if ((index++ % stride) != 0) continue; // Sample large plans for client FPS.
            BlockPos p=entry.getKey();
            float red=style==0 ? 1.0f : 0.25f, green=style==0 ? 0.82f : 0.85f;
            LevelRenderer.renderLineBox(pose, lines, p.getX(),p.getY(),p.getZ(),p.getX()+1,p.getY()+1,p.getZ()+1,red,green,1.0f,0.38f);
        }
        buffer.endBatch(RenderType.lines()); pose.popPose();
    }
}
