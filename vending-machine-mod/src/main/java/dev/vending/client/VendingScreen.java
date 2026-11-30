package dev.vending.client;

import dev.vending.VendingMod;
import dev.vending.menu.Shop;
import dev.vending.menu.VendingMenu;
import dev.vending.network.VendingNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

public final class VendingScreen extends AbstractContainerScreen<VendingMenu> {
    private static final ResourceLocation BG = new ResourceLocation(VendingMod.ID, "textures/gui/vending_menu_background.png");
    public VendingScreen(VendingMenu menu, Inventory inventory, Component title) {
        super(menu, inventory, title); imageWidth = 288; imageHeight = 180;
    }
    @Override protected void init() {
        super.init();
        for (int i = 0; i < Shop.values().length; i++) {
            final int index = i;
            addRenderableWidget(Button.builder(Component.translatable("menu.vending_fresh.buy"), b -> VendingNetwork.CHANNEL.sendToServer(new VendingNetwork.Purchase(menu.containerId, index)))
                    .bounds(leftPos + 220, topPos + (int)((49 + i * 30) * .75), 53, 15).build());
        }
    }
    @Override protected void renderBg(GuiGraphics graphics, float partialTick, int mouseX, int mouseY) {
        graphics.pose().pushPose();
        graphics.pose().translate(leftPos, topPos, 0);
        graphics.pose().scale(.75f, .75f, 1);
        graphics.blit(BG, 0, 0, 0, 0, 384, 240, 512, 256);
        graphics.pose().popPose();
        for (int i = 0; i < Shop.values().length; i++) {
            Shop product = Shop.values()[i];
            int y = topPos + (int)((45 + i * 30) * .75);
            graphics.renderItem(new ItemStack(product.item()), leftPos + 16, y + 2);
            graphics.drawString(font, product.item().getDescription(), leftPos + 33, y + 7, 0xeaf2f5, false);
            graphics.renderItem(new ItemStack(Items.EMERALD), leftPos + 162, y + 2);
            graphics.drawString(font, Integer.toString(product.price()), leftPos + 179, y + 7, 0xe5f9e9, false);
        }
    }
    @Override protected void renderLabels(GuiGraphics graphics, int mouseX, int mouseY) {
        graphics.drawString(font, title, 16, 14, 0xe9f6ff, false);
        graphics.drawString(font, Component.translatable("menu.vending_fresh.pay"), 16, 156, 0xb9cbd8, false);
    }
    @Override public void render(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        renderBackground(graphics);
        super.render(graphics, mouseX, mouseY, partialTick);
        renderTooltip(graphics, mouseX, mouseY);
    }
}
