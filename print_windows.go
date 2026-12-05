package main

// Real-size printing through the normal Windows print dialog.
// The picture is drawn straight onto the printer's page with GDI at its exact
// physical size (millimetres -> printer dots), centred on the sheet. No browser
// print preview and no "fit to page" step that could resize it.

import (
	"bytes"
	"errors"
	"fmt"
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
	noDpiScaling()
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

	// Show the normal print dialog. We don't touch the printer's own settings (many drivers
	// ignore edited orientation and print portrait anyway); instead we read the real page
	// the printer reports afterwards and turn the picture ourselves.
	pd := printDlgW{lStructSize: uint32(unsafe.Sizeof(printDlgW{})), hwndOwner: owner, nCopies: 1,
		Flags: pdReturnDC | pdNoPageNums | pdNoSelection | pdUseDevModeCopy}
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

	p := placeOnPage(wmm, hmm, dpiX, dpiY, physW, physH, offX, offY, printW, printH)
	x, y, tw, th, rotated, clipped := p.X, p.Y, p.W, p.H, p.Rotated, p.Clipped
	if rotated {
		rgba = rotate90(rgba)
	}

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
	info := fmt.Sprintf("paper %.0f×%.0f mm", float64(physW)/dpiX*25.4, float64(physH)/dpiY*25.4)
	if rotated {
		info += ", turned to fit"
	}
	if clipped {
		return "clipped|" + info, nil
	}
	return "printed|" + info, nil
}

// ---------- Cover Grabber's own print screen ----------
// The app lists printers, shows its own preview and works out the position itself
// (centre, keep inside, per-printer shift). Windows is only used to hand the dots to the printer.

var (
	winspool               = windows.NewLazySystemDLL("winspool.drv")
	procEnumPrintersW      = winspool.NewProc("EnumPrintersW")
	procGetDefaultPrinterW = winspool.NewProc("GetDefaultPrinterW")
	procCreateDCW          = gdi32.NewProc("CreateDCW")
	user32                 = windows.NewLazySystemDLL("user32.dll")
	procSetThreadDpiCtx    = user32.NewProc("SetThreadDpiAwarenessContext")
)

// noDpiScaling stops Windows display scaling (e.g. 125%) from touching this thread's drawing.
func noDpiScaling() {
	if procSetThreadDpiCtx.Find() == nil {
		procSetThreadDpiCtx.Call(^uintptr(3)) // DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 (-4)
	}
}

type printerInfo4 struct {
	pPrinterName *uint16
	pServerName  *uint16
	Attributes   uint32
}

func listPrinters() ([]map[string]any, error) {
	const flags = 0x2 | 0x4 // PRINTER_ENUM_LOCAL | PRINTER_ENUM_CONNECTIONS
	var need, n uint32
	procEnumPrintersW.Call(flags, 0, 4, 0, 0, uintptr(unsafe.Pointer(&need)), uintptr(unsafe.Pointer(&n)))
	out := []map[string]any{}
	if need == 0 {
		return out, nil
	}
	buf := make([]byte, need)
	r, _, _ := procEnumPrintersW.Call(flags, 0, 4, uintptr(unsafe.Pointer(&buf[0])), uintptr(need), uintptr(unsafe.Pointer(&need)), uintptr(unsafe.Pointer(&n)))
	if r == 0 {
		return out, errors.New("could not list printers")
	}
	def := ""
	var sz uint32 = 512
	db := make([]uint16, sz)
	if r, _, _ := procGetDefaultPrinterW.Call(uintptr(unsafe.Pointer(&db[0])), uintptr(unsafe.Pointer(&sz))); r != 0 {
		def = windows.UTF16ToString(db)
	}
	size := unsafe.Sizeof(printerInfo4{})
	for i := uint32(0); i < n; i++ {
		pi := (*printerInfo4)(unsafe.Pointer(&buf[uintptr(i)*size]))
		name := windows.UTF16PtrToString(pi.pPrinterName)
		out = append(out, map[string]any{"name": name, "default": name == def})
	}
	runtime.KeepAlive(buf)
	return out, nil
}

func printerDC(name string) (uintptr, error) {
	drv, _ := windows.UTF16PtrFromString("WINSPOOL")
	dev, _ := windows.UTF16PtrFromString(name)
	hdc, _, _ := procCreateDCW.Call(uintptr(unsafe.Pointer(drv)), uintptr(unsafe.Pointer(dev)), 0, 0)
	if hdc == 0 {
		return 0, errors.New("could not open the printer \"" + name + "\"")
	}
	return hdc, nil
}

type pageInfo struct{ dpiX, dpiY, physW, physH, offX, offY, printW, printH float64 }

func readPage(hdc uintptr) pageInfo {
	c := func(i int) float64 { r, _, _ := procGetDeviceCaps.Call(hdc, uintptr(i)); return float64(int32(r)) }
	return pageInfo{c(capLogPixX), c(capLogPixY), c(capPhysW), c(capPhysH), c(capPhysOffX), c(capPhysOffY), c(capHorzRes), c(capVertRes)}
}

// printerPage reports the paper and printable area in millimetres (top-left of the sheet = 0,0).
func printerPage(name string) (map[string]float64, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	noDpiScaling()
	hdc, err := printerDC(name)
	if err != nil {
		return nil, err
	}
	defer procDeleteDC.Call(hdc)
	p := readPage(hdc)
	if p.dpiX <= 0 || p.dpiY <= 0 || p.physW <= 0 {
		return nil, errors.New("the printer did not report its page size")
	}
	mx, my := 25.4/p.dpiX, 25.4/p.dpiY
	return map[string]float64{
		"paperW": p.physW * mx, "paperH": p.physH * my,
		"areaX": p.offX * mx, "areaY": p.offY * my, "areaW": p.printW * mx, "areaH": p.printH * my,
	}, nil
}

// printPlaced prints the picture with its top-left corner at (xmm, ymm) from the top-left of the
// sheet, exactly wmm x hmm (after turning it 90° if rotate is set).
func printPlaced(data []byte, name, title string, xmm, ymm, wmm, hmm float64, rotate bool, copies int) (string, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	noDpiScaling()
	src, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return "", errors.New("could not read the picture: " + err.Error())
	}
	rgba := image.NewRGBA(src.Bounds())
	draw.Draw(rgba, rgba.Bounds(), image.White, image.Point{}, draw.Src)
	draw.Draw(rgba, rgba.Bounds(), src, src.Bounds().Min, draw.Over)
	if rotate {
		rgba = rotate90(rgba)
	}
	hdc, err := printerDC(name)
	if err != nil {
		return "", err
	}
	defer procDeleteDC.Call(hdc)
	p := readPage(hdc)
	if p.dpiX <= 0 || p.dpiY <= 0 {
		return "", errors.New("the printer did not report its page size")
	}
	x := int(xmm/25.4*p.dpiX+0.5) - int(p.offX)
	y := int(ymm/25.4*p.dpiY+0.5) - int(p.offY)
	tw := int(wmm/25.4*p.dpiX + 0.5)
	th := int(hmm/25.4*p.dpiY + 0.5)

	b := rgba.Bounds()
	w, h := b.Dx(), b.Dy()
	pix := make([]byte, w*h*4)
	for i := 0; i < w*h; i++ {
		pix[i*4+0], pix[i*4+1], pix[i*4+2] = rgba.Pix[i*4+2], rgba.Pix[i*4+1], rgba.Pix[i*4+0]
	}
	bih := bitmapInfoHeader{biSize: 40, biWidth: int32(w), biHeight: -int32(h), biPlanes: 1, biBitCount: 32}
	dn, _ := windows.UTF16PtrFromString(title)
	di := docInfoW{cbSize: int32(unsafe.Sizeof(docInfoW{})), lpszDocName: dn}
	if r, _, _ := procStartDocW.Call(hdc, uintptr(unsafe.Pointer(&di))); int32(r) <= 0 {
		return "", errors.New("the printer would not start the job")
	}
	if copies < 1 {
		copies = 1
	}
	if copies > 50 {
		copies = 50
	}
	for c := 0; c < copies; c++ {
		if r, _, _ := procStartPage.Call(hdc); int32(r) <= 0 {
			procAbortDoc.Call(hdc)
			return "", errors.New("the printer would not start the page")
		}
		procSetStretchMode.Call(hdc, 4)
		procSetBrushOrgEx.Call(hdc, 0, 0, 0)
		r, _, _ := procStretchDIBits.Call(hdc, uintptr(x), uintptr(y), uintptr(tw), uintptr(th),
			0, 0, uintptr(w), uintptr(h), uintptr(unsafe.Pointer(&pix[0])), uintptr(unsafe.Pointer(&bih)), 0, 0x00CC0020)
		if int32(r) == 0 {
			procAbortDoc.Call(hdc)
			return "", errors.New("the printer would not take the picture")
		}
		procEndPage.Call(hdc)
	}
	runtime.KeepAlive(pix)
	runtime.KeepAlive(bih)
	procEndDoc.Call(hdc)
	return "printed", nil
}
