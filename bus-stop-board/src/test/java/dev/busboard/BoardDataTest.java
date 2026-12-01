package dev.busboard;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class BoardDataTest {
    @Test void countdownRoundsUpAndNeverNegative() {
        assertEquals("0 С",BusMtrReader.countdown(999,1000));
        assertEquals("1 С",BusMtrReader.countdown(1001,1000));
        assertEquals("1 МИН",BusMtrReader.countdown(61000,1000));
        assertEquals("2 МИН",BusMtrReader.countdown(62000,1000));
    }
    @Test void cleansAndLimitsUntrustedMtrStringsAndRowCount() {
        var row=new BoardSnapshot.Row("12|A\n§x", "М".repeat(100), "3 МИН");
        assertEquals("12 A  x",row.route());
        assertEquals(40,row.destination().length());
        assertEquals(4,new BoardSnapshot("",List.of(row,row,row,row,row)).rows().size());
    }
}
