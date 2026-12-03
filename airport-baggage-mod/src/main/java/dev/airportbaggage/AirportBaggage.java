package dev.airportbaggage;

import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(AirportBaggage.ID)
public final class AirportBaggage {
    public static final String ID="airport_baggage";
    public static final DeferredRegister<Block> BLOCKS=DeferredRegister.create(ForgeRegistries.BLOCKS,ID);
    public static final DeferredRegister<Item> ITEMS=DeferredRegister.create(ForgeRegistries.ITEMS,ID);
    public static final DeferredRegister<BlockEntityType<?>> ENTITIES=DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES,ID);
    public static final DeferredRegister<CreativeModeTab> TABS=DeferredRegister.create(Registries.CREATIVE_MODE_TAB,ID);
    public static final RegistryObject<Block> BELT=BLOCKS.register("belt",()->new BaggageBelt(BlockBehaviour.Properties.of().strength(2f),false,false));
    public static final RegistryObject<Block> SLOPE=BLOCKS.register("slope",()->new BaggageBelt(BlockBehaviour.Properties.of().strength(2f).noOcclusion(),true,false));
    public static final RegistryObject<Block> CURTAIN=BLOCKS.register("curtain_belt",()->new BaggageBelt(BlockBehaviour.Properties.of().strength(2f).noOcclusion(),false,true));
    public static final RegistryObject<Item> BELT_ITEM=ITEMS.register("belt",()->new BlockItem(BELT.get(),new Item.Properties()));
    public static final RegistryObject<Item> SLOPE_ITEM=ITEMS.register("slope",()->new BlockItem(SLOPE.get(),new Item.Properties()));
    public static final RegistryObject<Item> CURTAIN_ITEM=ITEMS.register("curtain_belt",()->new BlockItem(CURTAIN.get(),new Item.Properties()));
    public static final RegistryObject<Item> SUITCASE=ITEMS.register("suitcase",()->new Item(new Item.Properties().stacksTo(1)));
    @SuppressWarnings("ConstantConditions")
    public static final RegistryObject<BlockEntityType<BaggageEntity>> BELT_ENTITY=ENTITIES.register("belt",()->BlockEntityType.Builder.of(BaggageEntity::new,BELT.get(),SLOPE.get(),CURTAIN.get()).build(null));
    public static final RegistryObject<CreativeModeTab> TAB=TABS.register("baggage",()->CreativeModeTab.builder().title(Component.translatable("itemGroup.airport_baggage"))
        .icon(()->new ItemStack(SUITCASE.get())).displayItems((p,out)->{out.accept(SUITCASE.get());out.accept(BELT_ITEM.get());out.accept(SLOPE_ITEM.get());out.accept(CURTAIN_ITEM.get());}).build());
    public AirportBaggage() {
        var bus=FMLJavaModLoadingContext.get().getModEventBus();
        BLOCKS.register(bus); ITEMS.register(bus); ENTITIES.register(bus); TABS.register(bus);
    }
}
