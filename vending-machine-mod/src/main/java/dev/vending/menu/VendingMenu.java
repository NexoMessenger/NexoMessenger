package dev.vending.menu;

import dev.vending.VendingMod;
import dev.vending.block.VendingBlock;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;

public final class VendingMenu extends AbstractContainerMenu {
    private final BlockPos machine;
    public VendingMenu(int id, Inventory inventory, FriendlyByteBuf buffer) { this(id, inventory, buffer.readBlockPos()); }
    public VendingMenu(int id, Inventory inventory, BlockPos machine) {
        super(VendingMod.MENU.get(), id);
        this.machine = machine.immutable();
        // Hidden slots still let vanilla synchronize inventory changes during purchases.
        for (int i = 0; i < 36; i++) addSlot(new net.minecraft.world.inventory.Slot(inventory, i, -1000, -1000));
    }
    public BlockPos machine() { return machine; }
    @Override public boolean stillValid(Player player) {
        if (!player.level().hasChunkAt(machine)) return false;
        var lower = player.level().getBlockState(machine);
        var upper = player.level().getBlockState(machine.above());
        return lower.is(VendingMod.MACHINE.get()) && upper.is(VendingMod.MACHINE.get())
                && lower.getValue(VendingBlock.HALF) == DoubleBlockHalf.LOWER && upper.getValue(VendingBlock.HALF) == DoubleBlockHalf.UPPER
                && player.distanceToSqr(machine.getX()+0.5, machine.getY()+1.0, machine.getZ()+0.5) <= 64.0;
    }
    @Override public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }
}
