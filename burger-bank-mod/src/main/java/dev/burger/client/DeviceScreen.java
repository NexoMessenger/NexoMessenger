package dev.burger.client;

import dev.burger.block.DeviceBlock;
import dev.burger.data.Stock;
import dev.burger.menu.DeviceMenu;
import dev.burger.network.Channel;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;

public final class DeviceScreen extends AbstractContainerScreen<DeviceMenu> {
    private int selectedAmount=1;
    private int direction=1;
    public DeviceScreen(DeviceMenu menu,Inventory inventory,Component title){super(menu,inventory,title);imageWidth=292;imageHeight=190;}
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
            for(int i=0;i<Stock.values().length;i++){final int index=i;addRenderableWidget(button("Выбрать",210,48+i*33,70,()->send(10+index)));}
        }
    }
    @Override protected void renderBg(GuiGraphics g,float partial,int mx,int my){
        int x=leftPos,y=topPos;g.fill(x,y,x+imageWidth,y+imageHeight,0xff17212a);g.fill(x+4,y+4,x+imageWidth-4,y+imageHeight-4,0xff29363a);
        g.fill(x+9,y+9,x+imageWidth-9,y+39,menu.kind()==DeviceBlock.Kind.ATM?0xff186d4d:0xffc2641a);
        if(menu.kind()!=DeviceBlock.Kind.ATM){
            for(int i=0;i<Stock.values().length;i++){
                Stock s=Stock.values()[i];int ry=y+48+i*33;g.fill(x+11,ry,x+205,ry+24,0xff1b272c);g.renderItem(new ItemStack(s.item()),x+16,ry+4);
                g.drawString(font,s.item().getDescription(),x+35,ry+7,0xfff1f1e9,false);g.drawString(font,s.price()+" из.",x+170,ry+7,0xffb6f1bd,false);
            }
        }
    }
    @Override protected void renderLabels(GuiGraphics g,int mx,int my){
        g.drawString(font,title,16,19,0xffffffff,false);
        if(menu.kind()==DeviceBlock.Kind.ATM){
            g.drawString(font,menu.hasCard()?"Баланс: "+menu.balance():"Возьмите карту в руку",143,54,0xffe1f2df,false);
            int amount=selectedAmount==1?1:selectedAmount==2?5:10;
            g.drawString(font,(direction==1?"Внести: ":"Снять: ")+amount+" изумрудов",12,151,0xffd7e9e2,false);
        }else g.drawString(font,"Выберите товар, затем оплатите картой",12,160,0xffd8e8de,false);
    }
    @Override public void render(GuiGraphics g,int mx,int my,float partial){renderBackground(g);super.render(g,mx,my,partial);renderTooltip(g,mx,my);}
}
