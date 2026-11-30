package dev.station.schedule.client;

import dev.station.schedule.registry.ModBlockEntities;
import net.minecraftforge.client.event.EntityRenderersEvent;

public final class ClientModEvents {
    private ClientModEvents() {
    }

    public static void onRegisterRenderers(EntityRenderersEvent.RegisterRenderers event) {
        event.registerBlockEntityRenderer(ModBlockEntities.SCHEDULE_BOARD_BE.get(), StationBoardRenderer::new);
    }
}
