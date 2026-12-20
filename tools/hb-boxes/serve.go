package main

import (
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
)

var safe = regexp.MustCompile(`^[\w.-]+$`)

func main() {
	dir, out := os.Args[1], os.Args[2]
	http.HandleFunc("/save", func(w http.ResponseWriter, r *http.Request) {
		n := r.URL.Query().Get("name")
		if r.Method != "POST" || !safe.MatchString(n) {
			http.Error(w, "bad", 400)
			return
		}
		b, _ := io.ReadAll(io.LimitReader(r.Body, 20<<20))
		os.WriteFile(filepath.Join(out, n), b, 0644)
		w.Write([]byte("ok"))
	})
	http.Handle("/", http.FileServer(http.Dir(dir)))
	log.Fatal(http.ListenAndServe("127.0.0.1:8765", nil))
}
