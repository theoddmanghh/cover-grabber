package main

import "testing"

func mm(d int, dpi float64) float64 { return float64(d) / dpi * 25.4 }

func TestPlace(t *testing.T) {
	cases := []struct {
		name                                     string
		w, h                                     float64
		physW, physH, offX, offY, printW, printH int
		dpi                                      float64
		rot, clip                                bool
	}{
		{"DVD on A4 portrait", 273, 183, 4960, 7016, 100, 100, 4760, 6816, 600, true, false},
		{"DVD on A4 landscape", 273, 183, 7016, 4960, 100, 100, 6816, 4760, 600, false, false},
		{"DVD on A4 portrait, uneven margins", 273, 183, 4960, 7016, 60, 300, 4840, 6600, 600, true, false},
		{"DVD on Letter portrait (too tall)", 273, 183, 5100, 6600, 100, 100, 4900, 6400, 600, true, true},
		{"Blu-ray on A4 portrait", 269, 148, 4960, 7016, 100, 100, 4760, 6816, 600, true, false},
		{"A4 poster on A4 (bigger than printable)", 210, 297, 4960, 7016, 100, 100, 4760, 6816, 600, false, true},
	}
	for _, c := range cases {
		p := placeOnPage(c.w, c.h, c.dpi, c.dpi, c.physW, c.physH, c.offX, c.offY, c.printW, c.printH)
		// centre of the picture on the physical sheet, in mm
		cx := mm(p.X+c.offX+p.W/2, c.dpi)
		cy := mm(p.Y+c.offY+p.H/2, c.dpi)
		t.Logf("%-42s size %.1fx%.1f mm  centre %.1f,%.1f of sheet %.1fx%.1f  inside printable: %v  rotated=%v clipped=%v",
			c.name, mm(p.W, c.dpi), mm(p.H, c.dpi), cx, cy, mm(c.physW, c.dpi), mm(c.physH, c.dpi),
			p.X >= 0 && p.Y >= 0 && p.X+p.W <= c.printW && p.Y+p.H <= c.printH, p.Rotated, p.Clipped)
		if p.Rotated != c.rot || p.Clipped != c.clip {
			t.Errorf("%s: rotated=%v clipped=%v", c.name, p.Rotated, p.Clipped)
		}
	}
}
