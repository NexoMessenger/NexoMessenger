package dev.burger.client;

import dev.burger.BurgerMod;
import dev.burger.block.DeviceBlock;
import dev.burger.data.Stock;
import dev.burger.menu.DeviceMenu;
import dev.burger.network.Channel;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;

public final class DeviceScreen extends AbstractContainerScreen<DeviceMenu> {
    private static final String[] ART={"burger","fries","drink"};
    private int selectedAmount=1;
    private int direction=1;
    private int selectedProduct=-1;
    private Button payButton, readerButton;
    public DeviceScreen(DeviceMenu menu,Inventory inventory,Component title){
        super(menu,inventory,title);imageWidth=292;imageHeight=menu.kind()==DeviceBlock.Kind.ATM?190:210;
    }
    private void send(int action){Channel.NETWORK.sendToServer(new Channel.Action(menu.containerId,action));}
    private Button button(String text,int x,int y,int width,Runnable action){return Button.builder(Component.literal(text),b->action.run()).bounds(leftPos+x,topPos+y,width,20).build();}
    @Override protected void init(){super.init();
        if(menu.kind()==DeviceBlock.Kind.ATM){
            addRenderableWidget(button("Завести карту",12,48,120,()->send(0)));
            addRenderableWidget(button("Внести",12,92,80,()->{direction=1;}));
            addRenderableWidget(button("Снять",98,92,80,()->{direction=4;}));
            addRenderableWidget(button("1",12,120,42,()->selectedAmount=1));
            addRenderableWidget(button("5",60,120,42,()->selectedAmount=2));
            addRenderableWidget(button("10",108,120,42,()->selectedAmount=3));
            addRenderableWidget(button("Подтвердить",160,120,120,()->send(direction+selectedAmount-1)));
        } else {
            for(int i=0;i<Stock.values().length;i++){
                final int index=i;
                addRenderableWidget(button("Выбрать",14+i*91,158,82,()->{selectedProduct=index;payButton.active=true;readerButton.active=true;}));
            }
            payButton=addRenderableWidget(button("Оплатить",12,184,83,()->send(20+selectedProduct)));
            readerButton=addRenderableWidget(button("Считыватель",100,184,92,()->send(10+selectedProduct)));
            payButton.active=selectedProduct>=0;readerButton.active=selectedProduct>=0;
            addRenderableWidget(button("Отмена",197,184,83,this::onClose));
        }
    }
    @Override protected void renderBg(GuiGraphics g,float partial,int mx,int my){
        int x=leftPos,y=topPos;
        if(menu.kind()==DeviceBlock.Kind.ATM){
            g.fill(x,y,x+imageWidth,y+imageHeight,0xff17212a);g.fill(x+4,y+4,x+imageWidth-4,y+imageHeight-4,0xff29363a);
            g.fill(x+9,y+9,x+imageWidth-9,y+39,0xff186d4d);return;
        }
        g.fill(x,y,x+imageWidth,y+imageHeight,0xff563321);
        g.fill(x+3,y+3,x+imageWidth-3,y+imageHeight-3,0xffd96a22);
        g.fill(x+7,y+7,x+imageWidth-7,y+imageHeight-7,0xffffedd4);
        g.fill(x+10,y+37,x+282,y+38,0xffdfbea0);
        for(int i=0;i<Stock.values().length;i++){
            int px=x+11+i*91;
            g.fill(px,y+43,px+88,y+155,i==selectedProduct?0xff287d46:0xff9d4a20);
            g.fill(px+2,y+45,px+86,y+153,i==selectedProduct?0xff49b767:0xffef8b2c);
            g.fill(px+5,y+48,px+83,y+150,0xfffff6e6);
            ResourceLocation image=new ResourceLocation(BurgerMod.ID,"textures/gui/"+ART[i]+".png");
            g.blit(image,px+20,y+52,0,0,48,48,48,48);
            Stock s=Stock.values()[i];
            g.drawCenteredString(font,s.item().getDescription(),px+44,y+105,0xff4d2c20);
            g.drawCenteredString(font,s.price()+" изумр.",px+44,y+126,0xff267044);
        }
    }
    @Override protected void renderLabels(GuiGraphics g,int mx,int my){
        if(menu.kind()==DeviceBlock.Kind.ATM){
            g.drawString(font,title,16,19,0xffffffff,false);
            g.drawString(font,menu.hasCard()?"Баланс: "+menu.balance():"Возьмите карту в руку",143,54,0xffe1f2df,false);
            int amount=selectedAmount==1?1:selectedAmount==2?5:10;
            g.drawString(font,(direction==1?"Внести: ":"Снять: ")+amount+" изумрудов",12,151,0xffd7e9e2,false);
        } else {
            g.drawCenteredString(font,Component.literal("МЕНЮ РЕСТОРАНА"),imageWidth/2,14,0xff57321f);
            g.drawCenteredString(font,Component.literal("Выберите товар, карта в руке"),imageWidth/2,27,0xff784c31);
        }
    }
    @Override public void render(GuiGraphics g,int mx,int my,float partial){renderBackground(g);super.render(g,mx,my,partial);renderTooltip(g,mx,my);}
}
