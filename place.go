package main

// placement holds where a picture goes on the printer page, in printer dots.
type placement struct {
	X, Y, W, H       int
	Rotated, Clipped bool
}

// placeOnPage works out the exact-size position for a wmm x hmm picture: turned 90° if that
// fits the paper better, centred on the physical sheet, and slid inside the printable area
// when the printer's unprintable margins are uneven. Coordinates start at the printable corner.
func placeOnPage(wmm, hmm, dpiX, dpiY float64, physW, physH, offX, offY, printW, printH int) placement {
	over := func(w, h int) int {
		o := 0
		if w > printW {
			o += w - printW
		}
		if h > printH {
			o += h - printH
		}
		return o
	}
	tw, th := int(wmm/25.4*dpiX+0.5), int(hmm/25.4*dpiY+0.5)
	rw, rh := int(hmm/25.4*dpiX+0.5), int(wmm/25.4*dpiY+0.5)
	p := placement{W: tw, H: th}
	if over(rw, rh) < over(tw, th) {
		p.W, p.H, p.Rotated = rw, rh, true
	}
	clamp := func(v, size, area int) int {
		if size <= area {
			if v < 0 {
				return 0
			}
			if v+size > area {
				return area - size
			}
			return v
		}
		return (area - size) / 2
	}
	p.X = clamp((physW-p.W)/2-offX, p.W, printW)
	p.Y = clamp((physH-p.H)/2-offY, p.H, printH)
	p.Clipped = over(p.W, p.H) > 0
	return p
}
