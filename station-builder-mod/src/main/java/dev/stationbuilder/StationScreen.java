package dev.stationbuilder;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;

public final class StationScreen extends Screen {
    private static final ResourceLocation CLASSIC=new ResourceLocation(StationBuilder.ID,"textures/gui/classic.png");
    private static final ResourceLocation MODERN=new ResourceLocation(StationBuilder.ID,"textures/gui/modern.png");
    public StationScreen() { super(Component.literal("Выбор станции")); }
    @Override protected void init() {
        int x=width/2-132, y=height/2-65;
        addRenderableWidget(Button.builder(Component.literal("Классическая"),b -> ClientState.select(0)).bounds(x,y+113,120,20).build());
        addRenderableWidget(Button.builder(Component.literal("Современная"),b -> ClientState.select(1)).bounds(x+144,y+113,120,20).build());
    }
    @Override public void render(GuiGraphics g,int mouseX,int mouseY,float partial) {
        renderBackground(g); int x=width/2-132,y=height/2-65;
        g.drawCenteredString(font,title,width/2,y-24,0xffffff);
        g.blit(CLASSIC,x,y,0,0,120,105,120,105);
        g.blit(MODERN,x+144,y,0,0,120,105,120,105);
        g.drawCenteredString(font,Component.literal("Концепты · 110 блоков · без рельс"),width/2,y+139,0xc7d5df);
        super.render(g,mouseX,mouseY,partial);
    }
    @Override public boolean isPauseScreen() { return false; }
}
