package dev.stationbuilder;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;

public final class StationScreen extends Screen {
    private static final ResourceLocation[] IMAGES={tex("classic"),tex("modern"),tex("green"),tex("blue"),tex("yellow"),tex("large"),tex("terminal")};
    private static final String[] NAMES={"Классическая","Современная","Зелёный дом","Синий дом","Жёлтый дом","Большой дом","Вокзал"};
    private boolean buildings=false;
    private static ResourceLocation tex(String name) { return new ResourceLocation(StationBuilder.ID,"textures/gui/"+name+".png"); }
    public StationScreen() { super(Component.literal("Конструктор")); }
    @Override protected void init() { rebuild(); }
    private void rebuild() {
        clearWidgets();
        int x=width/2-138, y=height/2-102;
        addRenderableWidget(Button.builder(Component.literal("Станции метро"),b->{buildings=false;rebuild();}).bounds(x,y,132,20).build());
        addRenderableWidget(Button.builder(Component.literal("Постройки"),b->{buildings=true;rebuild();}).bounds(x+144,y,132,20).build());
        int start=buildings?2:0, end=buildings?7:2;
        for(int i=start;i<end;i++) {
            final int id=i, n=i-start, col=n%3, row=n/3;
            addRenderableWidget(Button.builder(Component.literal(NAMES[i]),b->ClientState.select(id))
                .bounds(x+col*94,y+28+row*77+51,88,20).build());
        }
    }
    @Override public void render(GuiGraphics g,int mouseX,int mouseY,float partial) {
        renderBackground(g); int x=width/2-138,y=height/2-102;
        int start=buildings?2:0, end=buildings?7:2;
        for(int i=start;i<end;i++) {
            int n=i-start;
            g.blit(IMAGES[i],x+(n%3)*94,y+28+(n/3)*77,0,0,88,48,88,48);
        }
        g.drawCenteredString(font,Component.literal("Картинки — концепты, не скриншоты"),width/2,y+190,0xc7d5df);
        super.render(g,mouseX,mouseY,partial);
    }
    @Override public boolean isPauseScreen() { return false; }
}
