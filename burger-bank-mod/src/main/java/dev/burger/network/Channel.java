package dev.burger.network;

import dev.burger.BurgerMod;
import dev.burger.block.DeviceBlock;
import dev.burger.data.RestaurantActions;
import dev.burger.menu.DeviceMenu;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;
import java.util.Optional;
import java.util.function.Supplier;

public final class Channel {
    private static final String VERSION="1";
    public static final SimpleChannel NETWORK=NetworkRegistry.newSimpleChannel(new ResourceLocation(BurgerMod.ID,"main"),()->VERSION,VERSION::equals,VERSION::equals);
    private Channel(){}
    public static void register(){NETWORK.registerMessage(0,Action.class,Action::encode,Action::decode,Action::handle,Optional.of(NetworkDirection.PLAY_TO_SERVER));}
    // ATM: 0 issue; 1..3 deposit; 4..6 withdraw. Kiosk: 10..12 products.
    public record Action(int menuId,int action){
        public static void encode(Action p,FriendlyByteBuf b){b.writeVarInt(p.menuId);b.writeVarInt(p.action);}
        public static Action decode(FriendlyByteBuf b){return new Action(b.readVarInt(),b.readVarInt());}
        public static void handle(Action p,Supplier<NetworkEvent.Context> supplier){NetworkEvent.Context ctx=supplier.get();ctx.enqueueWork(()->{
            ServerPlayer player=ctx.getSender();
            if(player==null||!player.isAlive()||player.isSpectator()||!(player.containerMenu instanceof DeviceMenu menu)||menu.containerId!=p.menuId||!menu.stillValid(player))return;
            if(menu.kind()==DeviceBlock.Kind.ATM){
                if(p.action==0)RestaurantActions.issue(player,player.serverLevel());
                else if(p.action>=1&&p.action<=6){int[] amounts={1,5,10};RestaurantActions.transact(player,player.serverLevel(),amounts[(p.action-1)%3],p.action<=3);}
                menu.broadcastChanges();
            }else if(menu.kind()==DeviceBlock.Kind.KIOSK&&p.action>=10&&p.action<=12){
                if(RestaurantActions.select(player,menu.position(),p.action-10))player.closeContainer();
            }else if(menu.kind()==DeviceBlock.Kind.KIOSK&&p.action>=20&&p.action<=22){
                if(RestaurantActions.orderAtKiosk(player,menu.position(),p.action-20))player.closeContainer();
            }
        });ctx.setPacketHandled(true);}
    }
}
