package dev.busboard;

import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraft.world.level.material.PushReaction;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(BusBoardMod.ID)
public final class BusBoardMod {
    public static final String ID = "bus_board";
    private static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, ID);
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, ID);
    private static final DeferredRegister<BlockEntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, ID);
    private static final DeferredRegister<CreativeModeTab> TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, ID);
    public static final RegistryObject<Block> BOARD = BLOCKS.register("bus_board", () -> new BusBoardBlock(
            BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_BLACK).strength(2.0F).sound(SoundType.METAL)
                    .noOcclusion().pushReaction(PushReaction.BLOCK)));
    public static final RegistryObject<Item> BOARD_ITEM = ITEMS.register("bus_board", () -> new BlockItem(BOARD.get(), new Item.Properties()));
    public static final RegistryObject<BlockEntityType<BusBoardEntity>> ENTITY = ENTITIES.register("bus_board", () ->
            BlockEntityType.Builder.of(BusBoardEntity::new, BOARD.get()).build(null));
    public static final RegistryObject<CreativeModeTab> TAB = TABS.register("bus_board", () -> CreativeModeTab.builder()
            .title(Component.translatable("itemGroup.bus_board"))
            .icon(() -> new ItemStack(BOARD_ITEM.get()))
            .displayItems((parameters, output) -> output.accept(BOARD_ITEM.get())).build());

    public BusBoardMod() {
        var bus = FMLJavaModLoadingContext.get().getModEventBus();
        BLOCKS.register(bus); ITEMS.register(bus); ENTITIES.register(bus); TABS.register(bus);
        DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> bus.addListener(BusBoardClient::register));
    }
}
