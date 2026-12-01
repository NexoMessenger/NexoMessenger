package dev.burger.data;

import dev.burger.BankCard;
import dev.burger.BurgerMod;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import java.util.*;

/** Server-side transaction boundaries. No trust in client prices, card data, or inventory. */
public final class RestaurantActions {
    private record Pending(ResourceKey<Level> dimension,BlockPos kiosk,int product,long expires) { }
    private static final Map<MinecraftServer,Map<UUID,Pending>> PENDING=new WeakHashMap<>();
    private RestaurantActions() {}
    private static void tell(Player player,String text){player.displayClientMessage(Component.literal(text),true);}
    private static long now(ServerLevel level){return level.getServer().overworld().getGameTime();}
    public static boolean issue(Player player,ServerLevel level) {
        ItemStack card=BankCard.issue(player.getUUID());
        if(!InventoryOps.room(player.getInventory(),card,1)){tell(player,"Нет места для карты!");return false;}
        RestaurantData.get(level).open(player.getUUID());InventoryOps.give(player.getInventory(),card,1);tell(player,"Карта выдана. Баланс хранится на сервере.");return true;
    }
    public static boolean transact(Player player,ServerLevel level,int amount,boolean deposit) {
        RestaurantData bank=RestaurantData.get(level);UUID id=player.getUUID();
        if(!BankCard.valid(player)||!bank.exists(id)){tell(player,"Возьмите свою банковскую карту в руку.");return false;}
        if(amount!=1&&amount!=5&&amount!=10){return false;}
        if(deposit){
            if(InventoryOps.count(player.getInventory(),Items.EMERALD)<amount){tell(player,"Недостаточно изумрудов в инвентаре.");return false;}
            if(!bank.credit(id,amount)){tell(player,"Превышен максимум баланса.");return false;}
            InventoryOps.remove(player.getInventory(),Items.EMERALD,amount);
        }else{
            if(bank.balance(id)<amount){tell(player,"Недостаточно средств на карте.");return false;}
            if(!InventoryOps.room(player.getInventory(),new ItemStack(Items.EMERALD),amount)){tell(player,"Нет места для изумрудов.");return false;}
            bank.debit(id,amount);InventoryOps.give(player.getInventory(),new ItemStack(Items.EMERALD),amount);
        }
        tell(player,(deposit?"Внесено: ":"Снято: ")+amount+" изумрудов");return true;
    }
    public static boolean select(ServerPlayer player,BlockPos kiosk,int product){
        Stock stock=Stock.byIndex(product);if(stock==null)return false;
        ServerLevel level=player.serverLevel();
        PENDING.computeIfAbsent(level.getServer(),k->new HashMap<>()).put(player.getUUID(),new Pending(level.dimension(),kiosk.immutable(),product,now(level)+1200));
        tell(player,"Выбрано: "+stock.item().getDescription().getString()+". С картой нажмите на нижнюю часть терминала или на платёжное устройство рядом.");return true;
    }
    public static boolean pay(ServerPlayer player,BlockPos payment){
        ServerLevel level=player.serverLevel();Map<UUID,Pending> pending=PENDING.get(level.getServer());Pending p=pending==null?null:pending.get(player.getUUID());
        if(p==null||now(level)>p.expires()||!p.dimension().equals(level.dimension())){if(pending!=null)pending.remove(player.getUUID());tell(player,"Сначала выберите заказ на терминале.");return false;}
        if(!level.hasChunkAt(p.kiosk())||!level.getBlockState(p.kiosk()).is(BurgerMod.KIOSK.get())||p.kiosk().distManhattan(payment)>4){tell(player,"Платёжный терминал должен быть рядом с выбранным терминалом заказа.");return false;}
        if(!BankCard.valid(player)){tell(player,"Возьмите свою карту в руку.");return false;}
        RestaurantData data=RestaurantData.get(level);RestaurantData.Order order=data.createOrder(player.getUUID(),p.product(),now(level));
        if(order==null){tell(player,"Недостаточно денег или очередь заказов заполнена.");return false;}
        pending.remove(player.getUUID());tell(player,"Оплачено! Номер заказа: №"+order.number()+". Готовится.");return true;
    }
    /** Pay directly from a validated kiosk menu, without creating a pending selection. */
    public static boolean orderAtKiosk(ServerPlayer player,BlockPos kiosk,int product){
        ServerLevel level=player.serverLevel();
        if(Stock.byIndex(product)==null || !level.hasChunkAt(kiosk) || !level.getBlockState(kiosk).is(BurgerMod.KIOSK.get())
                || player.distanceToSqr(kiosk.getX()+.5,kiosk.getY()+1,kiosk.getZ()+.5)>64) return false;
        if(!BankCard.valid(player)){tell(player,"Возьмите свою карту в руку.");return false;}
        RestaurantData.Order order=RestaurantData.get(level).createOrder(player.getUUID(),product,now(level));
        if(order==null){tell(player,"Недостаточно денег или очередь заказов заполнена.");return false;}
        Map<UUID,Pending> pending=PENDING.get(level.getServer());if(pending!=null)pending.remove(player.getUUID());
        tell(player,"Оплачено! Номер заказа: №"+order.number()+". Готовится.");return true;
    }
    public static boolean pickup(ServerPlayer player){
        ServerLevel level=player.serverLevel();RestaurantData data=RestaurantData.get(level);RestaurantData.Order order=data.readyFor(player.getUUID(),now(level));
        if(order==null){tell(player,"Готовых заказов пока нет.");return false;}
        ItemStack item=new ItemStack(Objects.requireNonNull(Stock.byIndex(order.product())).item());
        if(!InventoryOps.room(player.getInventory(),item,1)){tell(player,"Освободите место в инвентаре.");return false;}
        // Single server thread: checked inventory and order before committing, no yield in between.
        data.remove(order);InventoryOps.give(player.getInventory(),item,1);tell(player,"Заказ №"+order.number()+" выдан!");return true;
    }
}
