package dev.lift.fresh.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/** Original, illustrated beginner's manual. Images are drawn as simple pixel diagrams. */
public final class GuideScreen extends Screen {
    private int page;
    private int left, top;
    private Button previous, next;
    public GuideScreen() { super(Component.literal("Как построить лифт")); }
    @Override protected void init() {
        left = (width - 280) / 2; top = (height - 206) / 2;
        previous = addRenderableWidget(Button.builder(Component.literal("< Назад"), b -> change(-1)).bounds(left+17,top+180,74,20).build());
        next = addRenderableWidget(Button.builder(Component.literal("Далее >"), b -> change(1)).bounds(left+189,top+180,74,20).build());
        updateButtons();
    }
    private void change(int delta) { page = Math.max(0, Math.min(4,page+delta)); updateButtons(); }
    private void updateButtons() { previous.active = page > 0; next.active = page < 4; }
    private void text(GuiGraphics g, String text, int x, int y) { g.drawString(font,text,left+x,top+y,0xff493426,false); }
    private void rect(GuiGraphics g,int x1,int y1,int x2,int y2,int color){g.fill(left+x1,top+y1,left+x2,top+y2,color);}
    @Override public void render(GuiGraphics g,int mx,int my,float partial) {
        renderBackground(g);
        rect(g,0,0,280,206,0xff624432);rect(g,4,4,276,202,0xfff9edcc);rect(g,8,8,272,198,0xfffff5db);
        g.drawCenteredString(font, "КНИГА ЛИФТА — "+(page+1)+" / 5",left+140,top+13,0xff633b24);
        if(page==0) {
            text(g,"1. Шахта сверху",17,34);
            // North is the entrance; 2x2 pale cells are the clear cabin interior.
            rect(g,94,58,186,146,0xff827b70);rect(g,104,68,176,136,0xffe6ddd0);
            rect(g,106,70,138,100,0xfffffff4);rect(g,142,70,174,100,0xfffffff4);
            rect(g,106,104,138,134,0xfffffff4);rect(g,142,104,174,134,0xfffffff4);
            rect(g,96,70,103,84,0xff313f49);rect(g,96,120,103,134,0xff313f49);
            rect(g,177,70,184,84,0xff313f49);rect(g,177,120,184,134,0xff313f49);
            rect(g,120,57,160,65,0xfff9edcc);
            text(g,"Вход / север",105,45);text(g,"По 2 рейки на каждой боковой стене.",21,153);
            text(g,"Внутри 2×2 блока оставь пустыми.",21,165);
        } else if(page==1) {
            text(g,"2. Боковые направляющие",17,34);
            rect(g,61,53,219,130,0xff9d998b);rect(g,66,57,214,126,0xffdfd8c6);
            for(int x : new int[]{78,113,162,197}) { rect(g,x,57,x+5,126,0xff414f57);rect(g,x+2,57,x+3,126,0xffb8c6ca); }
            text(g,"Рейки идут снизу вверх без разрывов.",17,140);
            text(g,"Ставь их вплотную к боковым стенам.",17,152);
            text(g,"Над верхним этажом ещё 2 блока.",17,164);
        } else if(page==2) {
            text(g,"3. Отметь этажи",17,34);
            rect(g,78,51,198,128,0xffd5d0c4);rect(g,91,51,97,128,0xff414f57);rect(g,181,51,187,128,0xff414f57);
            rect(g,86,70,102,78,0xffe6a83d);rect(g,86,111,102,119,0xffe6a83d);
            rect(g,108,68,173,70,0xff74665a);rect(g,108,109,173,111,0xff74665a);
            text(g,"На передней левой рейке замени",17,139);
            text(g,"обычную на этажную на каждом этаже.",17,151);
            text(g,"Остальные три оставь обычными.",17,163);
        } else if(page==3) {
            text(g,"4. Кабина и кнопка",17,34);
            rect(g,70,51,210,130,0xffc0bbb0);rect(g,104,56,177,128,0xffe5e3df);
            rect(g,110,62,170,125,0xffa3b0b2);rect(g,139,62,141,125,0xff536068);
            rect(g,83,75,96,109,0xff56656b);rect(g,86,79,93,87,0xff9cdae4);rect(g,86,92,93,99,0xffd7d9d2);
            text(g,"Дверь 2×3 — перед северным входом.",17,140);
            text(g,"Панель — на стене левее этажной рейки.",17,152);
            text(g,"Кабину ставь на пол внутри шахты.",17,164);
        } else {
            text(g,"5. Как пользоваться",17,36);
            text(g,"▲ и ▼ вызывают кабину на этаж.",17,57);
            text(g,"Войди ПКМ, затем выбери этаж.",17,75);
            text(g,"В кабине G открывает выбор этажей.",17,93);
            text(g,"Shift позволяет выйти на этаже.",17,111);
            text(g,"На время проверки сделай копию мира.",17,142);
            text(g,"Если путь прерван, кабина остановится.",17,156);
        }
        super.render(g,mx,my,partial);
    }
    @Override public boolean isPauseScreen(){return false;}
}
