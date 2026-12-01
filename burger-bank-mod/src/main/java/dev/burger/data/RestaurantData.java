package dev.burger.data;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;
import org.jetbrains.annotations.NotNull;
import java.util.*;

/** A shared network per world. Money, order ownership and state live in server world data, never on a card. */
public final class RestaurantData extends SavedData {
    public static final int MAX_BALANCE=1_000_000;
    public static final long COOK_TICKS=200;
    private final Map<UUID,Integer> balances=new HashMap<>();
    private final List<Order> orders=new ArrayList<>();
    private int nextOrder=1;
    public record Order(int number,UUID owner,int product,long readyTick) { }
    public static RestaurantData get(ServerLevel level) {return level.getServer().overworld().getDataStorage().computeIfAbsent(RestaurantData::load,RestaurantData::new,"burger_bank_accounts_orders");}
    public static RestaurantData load(CompoundTag tag) {
        RestaurantData d=new RestaurantData();d.nextOrder=Math.max(1,tag.getInt("NextOrder"));
        for(String key:tag.getCompound("Accounts").getAllKeys())try {d.balances.put(UUID.fromString(key),Math.max(0,Math.min(MAX_BALANCE,tag.getCompound("Accounts").getInt(key))));}catch(IllegalArgumentException ignored){}
        ListTag list=tag.getList("Orders",Tag.TAG_COMPOUND);
        for(int i=0;i<list.size();i++) {CompoundTag o=list.getCompound(i); if(o.hasUUID("Owner")&&Stock.byIndex(o.getInt("Product"))!=null&&o.getInt("Number")>0)d.orders.add(new Order(o.getInt("Number"),o.getUUID("Owner"),o.getInt("Product"),o.getLong("Ready")));}
        return d;
    }
    @Override public @NotNull CompoundTag save(CompoundTag tag) {
        CompoundTag a=new CompoundTag();balances.forEach((id,balance)->a.putInt(id.toString(),balance));tag.put("Accounts",a);tag.putInt("NextOrder",nextOrder);
        ListTag list=new ListTag();for(Order o:orders){CompoundTag t=new CompoundTag();t.putInt("Number",o.number());t.putUUID("Owner",o.owner());t.putInt("Product",o.product());t.putLong("Ready",o.readyTick());list.add(t);}tag.put("Orders",list);return tag;
    }
    public boolean exists(UUID id){return balances.containsKey(id);}
    public int balance(UUID id){return balances.getOrDefault(id,0);}
    public void open(UUID id){if(!exists(id)){balances.put(id,0);setDirty();}}
    public boolean credit(UUID id,int amount){if(!exists(id)||amount<=0||amount>MAX_BALANCE-balance(id))return false;balances.put(id,balance(id)+amount);setDirty();return true;}
    public boolean debit(UUID id,int amount){if(!exists(id)||amount<=0||balance(id)<amount)return false;balances.put(id,balance(id)-amount);setDirty();return true;}
    public Order createOrder(UUID owner,int product,long now){
        Stock stock=Stock.byIndex(product);
        // Keep unclaimed orders, never silently discard; bound the list to avoid unbounded save growth.
        if(stock==null||orders.size()>=512||nextOrder==Integer.MAX_VALUE||!exists(owner)||balance(owner)<stock.price())return null;
        debit(owner,stock.price());Order order=new Order(nextOrder++,owner,product,now+COOK_TICKS);orders.add(order);setDirty();return order;
    }
    public List<Order> orders(){return List.copyOf(orders);}
    public Order readyFor(UUID owner,long now){for(Order o:orders)if(o.owner().equals(owner)&&o.readyTick()<=now)return o;return null;}
    public boolean remove(Order order){if(orders.remove(order)){setDirty();return true;}return false;}
}
