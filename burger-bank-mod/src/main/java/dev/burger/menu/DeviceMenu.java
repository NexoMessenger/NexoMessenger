package dev.burger.menu;

import dev.burger.BankCard;
import dev.burger.BurgerMod;
import dev.burger.block.DeviceBlock;
import dev.burger.data.RestaurantData;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.SimpleContainerData;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;

public final class DeviceMenu extends AbstractContainerMenu {
    private final BlockPos pos;
    private final DeviceBlock.Kind kind;
    private final Player player;
    private final SimpleContainerData state=new SimpleContainerData(3);
    public DeviceMenu(int id,Inventory inv,FriendlyByteBuf buf){this(id,inv,buf.readBlockPos(),readKind(buf));}
    private static DeviceBlock.Kind readKind(FriendlyByteBuf buf){int k=buf.readVarInt();if(k<0||k>=DeviceBlock.Kind.values().length)throw new IllegalArgumentException("bad device kind");return DeviceBlock.Kind.values()[k];}
    public DeviceMenu(int id,Inventory inv,BlockPos pos,DeviceBlock.Kind kind){super(BurgerMod.MENU.get(),id);this.pos=pos.immutable();this.kind=kind;this.player=inv.player;
        for(int i=0;i<36;i++)addSlot(new Slot(inv,i,-1000,-1000));addDataSlots(state);
    }
    public BlockPos position(){return pos;} public DeviceBlock.Kind kind(){return kind;}
    public boolean hasCard(){return state.get(0)==1;}
    public int balance(){return state.get(1)*1000+state.get(2);}
    @Override public void broadcastChanges(){
        if(player instanceof ServerPlayer p&&kind==DeviceBlock.Kind.ATM){RestaurantData bank=RestaurantData.get(p.serverLevel());boolean valid=BankCard.valid(p)&&bank.exists(p.getUUID());int b=valid?bank.balance(p.getUUID()):0;state.set(0,valid?1:0);state.set(1,b/1000);state.set(2,b%1000);}
        super.broadcastChanges();
    }
    @Override public boolean stillValid(Player p){
        if(!p.level().hasChunkAt(pos)||p.distanceToSqr(pos.getX()+.5,pos.getY()+1,pos.getZ()+.5)>64)return false;
        Block expected=kind==DeviceBlock.Kind.ATM?BurgerMod.ATM.get():kind==DeviceBlock.Kind.KIOSK?BurgerMod.KIOSK.get():null;
        if(expected==null)return false;
        var lower=p.level().getBlockState(pos);var upper=p.level().getBlockState(pos.above());
        return lower.is(expected)&&upper.is(expected)&&lower.getValue(DeviceBlock.HALF)==DoubleBlockHalf.LOWER&&upper.getValue(DeviceBlock.HALF)==DoubleBlockHalf.UPPER;
    }
    @Override public ItemStack quickMoveStack(Player p,int i){return ItemStack.EMPTY;}
}
