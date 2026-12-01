package dev.busboard;

import net.minecraftforge.client.event.EntityRenderersEvent;

public final class BusBoardClient {
    private BusBoardClient() { }
    public static void register(EntityRenderersEvent.RegisterRenderers event) { event.registerBlockEntityRenderer(BusBoardMod.ENTITY.get(),BusBoardRenderer::new); }
}
