package main

import (
	"image"
	_ "image/png"
	"os"

	"github.com/tc-hib/winres"
	"github.com/tc-hib/winres/version"
)

func main() {
	f, err := os.Open(os.Args[1])
	if err != nil { panic(err) }
	img, _, err := image.Decode(f)
	if err != nil { panic(err) }
	icon, err := winres.NewIconFromResizedImage(img, nil)
	if err != nil { panic(err) }
	rs := winres.ResourceSet{}
	rs.SetIcon(winres.ID(1), icon)
	v := version.Info{}
	v.SetFileVersion("1.0.0.0"); v.SetProductVersion("1.0.0.0")
	v.Set(0, version.ProductName, "Cover Grabber")
	v.Set(0, version.FileDescription, "Cover Grabber - game covers from The Cover Project")
	v.Set(0, version.CompanyName, "Cover Grabber")
	v.Set(0, version.Comments, "All covers come from The Cover Project (thecoverproject.net)")
	rs.SetVersionInfo(v)
	rs.SetManifest(winres.AppManifest{DPIAwareness: winres.DPIPerMonitorV2, UseCommonControlsV6: true})
	out, err := os.Create(os.Args[2])
	if err != nil { panic(err) }
	defer out.Close()
	if err := rs.WriteObject(out, winres.ArchAMD64); err != nil { panic(err) }
}
