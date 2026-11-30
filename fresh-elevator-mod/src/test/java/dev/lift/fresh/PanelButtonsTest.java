package dev.lift.fresh;

import dev.lift.fresh.block.PanelButtons;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PanelButtonsTest {
    @Test void upAndDownAreDistinctAndDisplayIsNotAButton() {
        assertEquals(1, PanelButtons.direction(.5, .5));
        assertEquals(-1, PanelButtons.direction(.5, .2));
        assertEquals(0, PanelButtons.direction(.5, .8));
        assertEquals(0, PanelButtons.direction(.1, .5));
    }
}
