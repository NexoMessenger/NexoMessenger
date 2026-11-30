package dev.station.mtr;

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.level.ChunkEvent;
import net.minecraftforge.event.server.ServerStoppedEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.slf4j.Logger;
import com.mojang.logging.LogUtils;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.*;

@Mod("station_mtr_bridge")
public final class StationMtrBridge {
    private static final Logger LOGGER = LogUtils.getLogger();
    private static final String KEY = "station_mtr_bridge";
    private static final String BOARD = "dev.station.schedule.blockentity.StationBoardBlockEntity";
    private static final String BOARD_BLOCK = "dev.station.schedule.block.StationBoardBlock";
    private static final Map<ServerLevel, Map<BlockPos, TransitionTracker>> ACTIVE = new WeakHashMap<>();
    private static final Map<ServerLevel, Set<ChunkPos>> PENDING_CHUNKS = new WeakHashMap<>();
    private static MtrReader reader;
    private static long lastWarning;

    public StationMtrBridge() { MinecraftForge.EVENT_BUS.register(this); }

    @SubscribeEvent
    public void commands(RegisterCommandsEvent event) {
        CommandDispatcher<CommandSourceStack> dispatcher = event.getDispatcher();
        dispatcher.register(Commands.literal("mtrboard").requires(source -> source.hasPermission(2))
                .then(Commands.literal("on").executes(ctx -> change(ctx.getSource(), true)))
                .then(Commands.literal("off").executes(ctx -> change(ctx.getSource(), false))));
    }

    private static int change(CommandSourceStack source, boolean enable) {
        try {
            ServerPlayer player = source.getPlayerOrException();
            HitResult hit = player.pick(10, 0, false);
            if (!(hit instanceof BlockHitResult blockHit)) throw new IllegalStateException("Посмотри на табло с расстояния до 10 блоков");
            ServerLevel level = source.getLevel();
            BlockPos clicked = blockHit.getBlockPos();
            BlockState state = level.getBlockState(clicked);
            Class<?> blockClass = Class.forName(BOARD_BLOCK);
            if (!blockClass.isInstance(state.getBlock())) throw new IllegalStateException("Посмотри именно на табло расписания");
            BlockPos master = (BlockPos) blockClass.getMethod("getMasterPos", BlockPos.class, BlockState.class).invoke(null, clicked, state);
            if (!level.hasChunkAt(master)) throw new IllegalStateException("Табло ещё не загружено");
            BlockEntity board = level.getBlockEntity(master);
            if (!isBoard(board)) throw new IllegalStateException("Главная часть табло не найдена");
            CompoundTag persistent = board.getPersistentData();
            boolean active = persistent.contains(KEY);
            if (enable) {
                if (active) throw new IllegalStateException("Автоматический режим уже включён");
                if (reader == null) reader = new MtrReader();
                TransitionTracker tracker = new TransitionTracker();
                reader.read(level, master, tracker, System.currentTimeMillis()); // validate before touching manual data
                CompoundTag backup = new CompoundTag();
                Object data = board.getClass().getMethod("getScheduleData").invoke(board);
                data.getClass().getMethod("saveToTag", CompoundTag.class).invoke(data, backup);
                persistent.put(KEY, backup);
                board.setChanged();
                ACTIVE.computeIfAbsent(level, ignored -> new HashMap<>()).put(master.immutable(), tracker);
                source.sendSuccess(() -> Component.literal("Автоматический режим включён. Ручное расписание сохранено; /mtrboard off восстановит его."), false);
            } else {
                if (!active) throw new IllegalStateException("Автоматический режим не включён");
                Class<?> dataClass = Class.forName("dev.station.schedule.data.BoardScheduleData");
                Object backup = dataClass.getMethod("loadFromTag", CompoundTag.class).invoke(null, persistent.getCompound(KEY));
                board.getClass().getMethod("setScheduleData", dataClass).invoke(board, backup);
                persistent.remove(KEY);
                board.setChanged();
                Map<BlockPos, TransitionTracker> boards = ACTIVE.get(level);
                if (boards != null) boards.remove(master);
                source.sendSuccess(() -> Component.literal("Автоматический режим выключен; ручное расписание восстановлено."), false);
            }
            return 1;
        } catch (Exception exception) {
            LOGGER.warn("MTR board command failed", exception);
            Throwable root = exception.getCause() == null ? exception : exception.getCause();
            source.sendFailure(Component.literal("Табло MTR: " + (root.getMessage() == null ? root.getClass().getSimpleName() : root.getMessage())));
            return 0;
        }
    }

    @SubscribeEvent
    public void chunkLoad(ChunkEvent.Load event) {
        if (!(event.getLevel() instanceof ServerLevel level) || !(event.getChunk() instanceof LevelChunk chunk)) return;
        // Block entities may still be stored as packed NBT at the time of this event.
        PENDING_CHUNKS.computeIfAbsent(level, ignored -> new HashSet<>()).add(chunk.getPos());
    }

    @SubscribeEvent
    public void chunkUnload(ChunkEvent.Unload event) {
        if (!(event.getLevel() instanceof ServerLevel level)) return;
        Set<ChunkPos> pending = PENDING_CHUNKS.get(level);
        if (pending != null) pending.remove(event.getChunk().getPos());
        Map<BlockPos, TransitionTracker> boards = ACTIVE.get(level);
        if (boards == null) return;
        int x = event.getChunk().getPos().x, z = event.getChunk().getPos().z;
        boards.keySet().removeIf(pos -> (pos.getX() >> 4) == x && (pos.getZ() >> 4) == z);
    }

    @SubscribeEvent
    public void tick(TickEvent.LevelTickEvent event) {
        if (event.phase != TickEvent.Phase.END || !(event.level instanceof ServerLevel level) || level.getGameTime() % 20 != 0) return;
        Set<ChunkPos> pending = PENDING_CHUNKS.remove(level);
        if (pending != null) {
            for (ChunkPos pos : pending) {
                if (!level.hasChunk(pos.x, pos.z)) continue;
                LevelChunk chunk = level.getChunk(pos.x, pos.z);
                for (BlockPos blockPos : chunk.getBlockEntitiesPos()) {
                    BlockEntity entity = chunk.getBlockEntity(blockPos);
                    if (isBoard(entity) && entity.getPersistentData().contains(KEY)) {
                        ACTIVE.computeIfAbsent(level, ignored -> new HashMap<>()).putIfAbsent(blockPos.immutable(), new TransitionTracker());
                    }
                }
            }
        }
        Map<BlockPos, TransitionTracker> boards = ACTIVE.get(level);
        if (boards == null || boards.isEmpty()) return;
        for (Iterator<Map.Entry<BlockPos, TransitionTracker>> iterator = boards.entrySet().iterator(); iterator.hasNext();) {
            Map.Entry<BlockPos, TransitionTracker> entry = iterator.next();
            if (!level.hasChunkAt(entry.getKey())) { iterator.remove(); continue; }
            BlockEntity board = level.getBlockEntity(entry.getKey());
            if (!isBoard(board) || !board.getPersistentData().contains(KEY)) { iterator.remove(); continue; }
            try {
                if (reader == null) reader = new MtrReader();
                MtrReader.Result result = reader.read(level, entry.getKey(), entry.getValue(), System.currentTimeMillis());
                updateBoard(board, result);
            } catch (Exception exception) {
                // Never present stale predictions as live data, and do not invent a transition after failure.
                entry.setValue(new TransitionTracker());
                try { updateBoard(board, new MtrReader.Result("Нет данных MTR", List.of())); }
                catch (ReflectiveOperationException ignored) { /* The board itself is incompatible. */ }
                long now = System.currentTimeMillis();
                if (now - lastWarning > 60_000) {
                    LOGGER.warn("MTR board update failed", exception);
                    lastWarning = now;
                }
            }
        }
    }

    @SubscribeEvent
    public void stopped(ServerStoppedEvent event) { ACTIVE.clear(); PENDING_CHUNKS.clear(); reader = null; }

    private static boolean isBoard(BlockEntity entity) { return entity != null && entity.getClass().getName().equals(BOARD); }

    private static void updateBoard(BlockEntity board, MtrReader.Result result) throws ReflectiveOperationException {
        Class<?> rowClass = Class.forName("dev.station.schedule.data.ScheduleRow");
        Class<?> dataClass = Class.forName("dev.station.schedule.data.BoardScheduleData");
        Constructor<?> rowConstructor = rowClass.getConstructor(String.class, String.class, String.class, String.class, String.class, String.class, String.class);
        List<Object> rows = new ArrayList<>();
        for (MtrReader.Row row : result.rows()) {
            rows.add(rowConstructor.newInstance(row.number(), row.category(), row.destination(), row.arrival(), row.departure(), row.track(), row.delay()));
        }
        Object data = dataClass.getConstructor(String.class, List.class).newInstance(result.station(), rows);
        Object old = board.getClass().getMethod("getScheduleData").invoke(board);
        CompoundTag oldTag = new CompoundTag(), newTag = new CompoundTag();
        Method save = dataClass.getMethod("saveToTag", CompoundTag.class);
        save.invoke(old, oldTag);
        save.invoke(data, newTag);
        if (!oldTag.equals(newTag)) board.getClass().getMethod("setScheduleData", dataClass).invoke(board, data);
    }
}
