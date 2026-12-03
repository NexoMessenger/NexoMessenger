package dev.samosbor.locksmith.order;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class LocksmithSavedData extends SavedData {
    private static final String DATA_NAME = "samosbor_locksmith_orders";

    private long nextTicketSequence = 1000L;
    private final Map<UUID, PlayerOrderState> playerStates = new HashMap<>();

    public LocksmithSavedData() {
    }

    public static LocksmithSavedData get(MinecraftServer server) {
        ServerLevel overworld = server.overworld();
        return overworld.getDataStorage().computeIfAbsent(
                LocksmithSavedData::load,
                LocksmithSavedData::new,
                DATA_NAME
        );
    }

    public PlayerOrderState getOrCreatePlayer(UUID playerId) {
        return playerStates.computeIfAbsent(playerId, k -> {
            setDirty();
            return new PlayerOrderState();
        });
    }

    public long issueNextTicketId() {
        nextTicketSequence++;
        setDirty();
        return nextTicketSequence;
    }

    public static LocksmithSavedData load(CompoundTag root) {
        LocksmithSavedData data = new LocksmithSavedData();
        data.nextTicketSequence = Math.max(1000L, root.getLong("NextTicketSequence"));

        ListTag playersList = root.getList("Players", Tag.TAG_COMPOUND);
        for (int i = 0; i < playersList.size(); i++) {
            CompoundTag pTag = playersList.getCompound(i);
            if (!pTag.hasUUID("PlayerUuid")) {
                continue;
            }
            UUID uuid = pTag.getUUID("PlayerUuid");
            List<String> offers = new ArrayList<>();
            ListTag offersTag = pTag.getList("Offers", Tag.TAG_STRING);
            for (int j = 0; j < offersTag.size(); j++) {
                offers.add(offersTag.getString(j));
            }
            PlayerOrderState state = new PlayerOrderState();
            state.setRawState(
                    offers,
                    pTag.getString("SelectedOrderId"),
                    pTag.getString("ActiveOrderId"),
                    pTag.getLong("ActiveTicketId"),
                    pTag.getBoolean("CraftedForActiveTicket"),
                    pTag.getString("LastCompletedOrderId"),
                    pTag.getInt("CompletedCount")
            );
            data.playerStates.put(uuid, state);
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag root) {
        root.putLong("NextTicketSequence", nextTicketSequence);

        ListTag playersList = new ListTag();
        for (Map.Entry<UUID, PlayerOrderState> entry : playerStates.entrySet()) {
            CompoundTag pTag = new CompoundTag();
            pTag.putUUID("PlayerUuid", entry.getKey());

            PlayerOrderState state = entry.getValue();
            ListTag offersTag = new ListTag();
            for (String offerId : state.getRawAvailableOffers()) {
                offersTag.add(StringTag.valueOf(offerId));
            }
            pTag.put("Offers", offersTag);
            pTag.putString("SelectedOrderId", state.getSelectedOrder() == null ? "" : state.getSelectedOrder().id());
            pTag.putString("ActiveOrderId", state.getActiveOrder() == null ? "" : state.getActiveOrder().id());
            pTag.putLong("ActiveTicketId", state.getActiveTicketId());
            pTag.putBoolean("CraftedForActiveTicket", state.isCraftedForActiveTicket());
            pTag.putString("LastCompletedOrderId", state.getLastCompletedOrderId());
            pTag.putInt("CompletedCount", state.getCompletedCount());

            playersList.add(pTag);
        }
        root.put("Players", playersList);
        return root;
    }
}
