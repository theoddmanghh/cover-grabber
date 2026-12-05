package main

// Real-size printing through the normal Windows print dialog.
// The picture is drawn straight onto the printer's page with GDI at its exact
// physical size (millimetres -> printer dots), centred on the sheet. No browser
// print preview and no "fit to page" step that could resize it.

import (
	"bytes"
	"errors"
	"image"
	"image/draw"
	_ "image/jpeg"
	_ "image/png"
	"runtime"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	comdlg32           = windows.NewLazySystemDLL("comdlg32.dll")
	gdi32              = windows.NewLazySystemDLL("gdi32.dll")
	kernel32           = windows.NewLazySystemDLL("kernel32.dll")
	ole32              = windows.NewLazySystemDLL("ole32.dll")
	procPrintDlgW      = comdlg32.NewProc("PrintDlgW")
	procCommDlgExtErr  = comdlg32.NewProc("CommDlgExtendedError")
	procStartDocW      = gdi32.NewProc("StartDocW")
	procStartPage      = gdi32.NewProc("StartPage")
	procEndPage        = gdi32.NewProc("EndPage")
	procEndDoc         = gdi32.NewProc("EndDoc")
	procAbortDoc       = gdi32.NewProc("AbortDoc")
	procDeleteDC       = gdi32.NewProc("DeleteDC")
	procGetDeviceCaps  = gdi32.NewProc("GetDeviceCaps")
	procStretchDIBits  = gdi32.NewProc("StretchDIBits")
	procSetStretchMode = gdi32.NewProc("SetStretchBltMode")
	procSetBrushOrgEx  = gdi32.NewProc("SetBrushOrgEx")
	procGlobalLock     = kernel32.NewProc("GlobalLock")
	procGlobalUnlock   = kernel32.NewProc("GlobalUnlock")
	procGlobalFree     = kernel32.NewProc("GlobalFree")
	procCoInitializeEx = ole32.NewProc("CoInitializeEx")
)

// PRINTDLGW, 64-bit layout (natural alignment, 120 bytes).
type printDlgW struct {
	lStructSize         uint32
	hwndOwner           uintptr
	hDevMode            uintptr
	hDevNames           uintptr
	hDC                 uintptr
	Flags               uint32
	nFromPage           uint16
	nToPage             uint16
	nMinPage            uint16
	nMaxPage            uint16
	nCopies             uint16
	hInstance           uintptr
	lCustData           uintptr
	lpfnPrintHook       uintptr
	lpfnSetupHook       uintptr
	lpPrintTemplateName uintptr
	lpSetupTemplateName uintptr
	hPrintTemplate      uintptr
	hSetupTemplate      uintptr
}

type docInfoW struct {
	cbSize       int32
	lpszDocName  *uint16
	lpszOutput   *uint16
	lpszDatatype *uint16
	fwType       uint32
}

type bitmapInfoHeader struct {
	biSize          uint32
	biWidth         int32
	biHeight        int32
	biPlanes        uint16
	biBitCount      uint16
	biCompression   uint32
	biSizeImage     uint32
	biXPelsPerMeter int32
	biYPelsPerMeter int32
	biClrUsed       uint32
	biClrImportant  uint32
}

const (
	pdReturnDC       = 0x00000100
	pdReturnDefault  = 0x00000400
	pdNoPageNums     = 0x00000008
	pdNoSelection    = 0x00000004
	pdUseDevModeCopy = 0x00040000

	capHorzRes   = 8
	capVertRes   = 10
	capLogPixX   = 88
	capLogPixY   = 90
	capPhysW     = 110
	capPhysH     = 111
	capPhysOffX  = 112
	capPhysOffY  = 113
	dmOrientFlag = 0x1
)

var errCancelled = errors.New("cancelled")

// setOrientation edits the printer settings so the dialog starts in landscape/portrait.
func setOrientation(hDevMode uintptr, landscape bool) {
	if hDevMode == 0 {
		return
	}
	p, _, _ := procGlobalLock.Call(hDevMode)
	if p == 0 {
		return
	}
	// DEVMODEW: dmFields at 72, dmOrientation at 76
	fields := (*uint32)(unsafe.Pointer(p + 72))
	orient := (*int16)(unsafe.Pointer(p + 76))
	*fields |= dmOrientFlag
	if landscape {
		*orient = 2
	} else {
		*orient = 1
	}
	procGlobalUnlock.Call(hDevMode)
}

func rotate90(src *image.RGBA) *image.RGBA {
	b := src.Bounds()
	dst := image.NewRGBA(image.Rect(0, 0, b.Dy(), b.Dx()))
	for y := 0; y < b.Dy(); y++ {
		for x := 0; x < b.Dx(); x++ {
			i := src.PixOffset(x, y)
			j := dst.PixOffset(b.Dy()-1-y, x)
			copy(dst.Pix[j:j+4], src.Pix[i:i+4])
		}
	}
	return dst
}

// printImageMM shows the Windows print dialog and prints img at exactly wmm x hmm millimetres.
func printImageMM(owner uintptr, data []byte, wmm, hmm float64, title string) (string, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	procCoInitializeEx.Call(0, 2) // the print dialog wants COM on this thread

	if wmm <= 0 || hmm <= 0 || wmm > 1000 || hmm > 1000 {
		return "", errors.New("bad print size")
	}
	src, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return "", errors.New("could not read the picture: " + err.Error())
	}
	rgba := image.NewRGBA(src.Bounds())
	draw.Draw(rgba, rgba.Bounds(), image.White, image.Point{}, draw.Src)
	draw.Draw(rgba, rgba.Bounds(), src, src.Bounds().Min, draw.Over)

	// 1) get the default printer settings, pre-set the orientation, 2) show the dialog
	pd := printDlgW{lStructSize: uint32(unsafe.Sizeof(printDlgW{})), hwndOwner: owner, Flags: pdReturnDefault, nCopies: 1}
	procPrintDlgW.Call(uintptr(unsafe.Pointer(&pd)))
	setOrientation(pd.hDevMode, wmm >= hmm)
	pd.Flags = pdReturnDC | pdNoPageNums | pdNoSelection | pdUseDevModeCopy
	pd.hDC = 0
	ok, _, _ := procPrintDlgW.Call(uintptr(unsafe.Pointer(&pd)))
	defer func() {
		if pd.hDevMode != 0 {
			procGlobalFree.Call(pd.hDevMode)
		}
		if pd.hDevNames != 0 {
			procGlobalFree.Call(pd.hDevNames)
		}
	}()
	if ok == 0 {
		if code, _, _ := procCommDlgExtErr.Call(); code != 0 {
			return "", errors.New("the print dialog could not open (no printer installed?)")
		}
		return "", errCancelled
	}
	hdc := pd.hDC
	if hdc == 0 {
		return "", errors.New("no printer was chosen")
	}
	defer procDeleteDC.Call(hdc)

	caps := func(i int) int { r, _, _ := procGetDeviceCaps.Call(hdc, uintptr(i)); return int(int32(r)) }
	dpiX, dpiY := float64(caps(capLogPixX)), float64(caps(capLogPixY))
	physW, physH := caps(capPhysW), caps(capPhysH)
	offX, offY := caps(capPhysOffX), caps(capPhysOffY)
	printW, printH := caps(capHorzRes), caps(capVertRes)
	if dpiX <= 0 || dpiY <= 0 || physW <= 0 {
		return "", errors.New("the printer did not report its page size")
	}

	tw := int(wmm/25.4*dpiX + 0.5)
	th := int(hmm/25.4*dpiY + 0.5)
	// Wrong way round for the paper the user picked? Turn the picture, not the size.
	if (tw > physW || th > physH) && th <= physW && tw <= physH {
		rgba = rotate90(rgba)
		tw = int(hmm/25.4*dpiX + 0.5)
		th = int(wmm/25.4*dpiY + 0.5)
	}
	// centre on the physical sheet; device coords start at the printable corner
	x := (physW-tw)/2 - offX
	y := (physH-th)/2 - offY
	clipped := x < 0 || y < 0 || x+tw > printW || y+th > printH

	// BGRA top-down DIB
	b := rgba.Bounds()
	w, h := b.Dx(), b.Dy()
	pix := make([]byte, w*h*4)
	for i := 0; i < w*h; i++ {
		pix[i*4+0] = rgba.Pix[i*4+2]
		pix[i*4+1] = rgba.Pix[i*4+1]
		pix[i*4+2] = rgba.Pix[i*4+0]
		pix[i*4+3] = 0
	}
	bih := bitmapInfoHeader{biSize: 40, biWidth: int32(w), biHeight: -int32(h), biPlanes: 1, biBitCount: 32}

	name, _ := windows.UTF16PtrFromString(title)
	di := docInfoW{cbSize: int32(unsafe.Sizeof(docInfoW{})), lpszDocName: name}
	if r, _, _ := procStartDocW.Call(hdc, uintptr(unsafe.Pointer(&di))); int32(r) <= 0 {
		return "", errors.New("the printer would not start the job")
	}
	if r, _, _ := procStartPage.Call(hdc); int32(r) <= 0 {
		procAbortDoc.Call(hdc)
		return "", errors.New("the printer would not start the page")
	}
	procSetStretchMode.Call(hdc, 4) // HALFTONE: smooth scaling
	procSetBrushOrgEx.Call(hdc, 0, 0, 0)
	r, _, _ := procStretchDIBits.Call(hdc,
		uintptr(x), uintptr(y), uintptr(tw), uintptr(th),
		0, 0, uintptr(w), uintptr(h),
		uintptr(unsafe.Pointer(&pix[0])), uintptr(unsafe.Pointer(&bih)),
		0, 0x00CC0020)
	runtime.KeepAlive(pix)
	runtime.KeepAlive(bih)
	if int32(r) == 0 {
		procAbortDoc.Call(hdc)
		return "", errors.New("the printer would not take the picture")
	}
	procEndPage.Call(hdc)
	procEndDoc.Call(hdc)
	if clipped {
		return "clipped", nil
	}
	return "printed", nil
}
