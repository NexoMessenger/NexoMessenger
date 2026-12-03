package dev.stationbuilder;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;

/** Two pages keep all choices reachable even on small game screens. */
public final class StationScreen extends Screen {
    private static final ResourceLocation[] IMAGES={tex("classic"),tex("modern"),tex("green"),tex("blue"),tex("yellow"),tex("large"),tex("terminal"),tex("mall"),tex("factory"),tex("airport")};
    private static final String[] NAMES={"Классическая","Современная","Зелёный дом","Синий (старый)","Жёлтый (старый)","Большой дом","Вокзал","Торговый центр","Завод","Аэропорт"};
    private static final int[][] PAGES={{2,3,4,5},{6,7,8,9}};
    private boolean buildings=false;
    private int page=0;
    private static ResourceLocation tex(String name) { return new ResourceLocation(StationBuilder.ID,"textures/gui/"+name+".png"); }
    public StationScreen() { super(Component.literal("Конструктор")); }
    private int[] choices() { return buildings ? PAGES[page] : new int[]{0,1}; }
    @Override protected void init() { rebuild(); }
    private void rebuild() {
        clearWidgets();
        int x=width/2-112,y=height/2-101;
        addRenderableWidget(Button.builder(Component.literal("Станции метро"),b->{buildings=false;page=0;rebuild();}).bounds(x,y,108,20).build());
        addRenderableWidget(Button.builder(Component.literal("Постройки"),b->{buildings=true;page=0;rebuild();}).bounds(x+116,y,108,20).build());
        int[] ids=choices();
        for(int n=0;n<ids.length;n++) {
            final int id=ids[n],col=n%2,row=n/2;
            addRenderableWidget(Button.builder(Component.literal(NAMES[id]),b->ClientState.select(id))
                .bounds(x+col*116,y+77+row*76,108,20).build());
        }
        if(buildings) {
            if(page>0) addRenderableWidget(Button.builder(Component.literal("◀ Назад"),b->{page--;rebuild();}).bounds(x,y+181,94,20).build());
            if(page<PAGES.length-1) addRenderableWidget(Button.builder(Component.literal("Далее ▶"),b->{page++;rebuild();}).bounds(x+130,y+181,94,20).build());
        }
    }
    @Override public void render(GuiGraphics g,int mouseX,int mouseY,float partial) {
        renderBackground(g); int x=width/2-112,y=height/2-101;
        int[] ids=choices();
        for(int n=0;n<ids.length;n++) g.blit(IMAGES[ids[n]],x+(n%2)*116+10,y+26+(n/2)*76,0,0,88,48,88,48);
        if(buildings) g.drawCenteredString(font,Component.literal((page+1)+" / "+PAGES.length),width/2,y+187,0xc7d5df);
        super.render(g,mouseX,mouseY,partial);
    }
    @Override public boolean isPauseScreen() { return false; }
}
