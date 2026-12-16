package main

import (
	"log"
	"net/http"

	"github.com/prometheus/client_golang/prometheus/promhttp"
)

func ServerMonitoring() {
	mux := http.NewServeMux()

	log.Printf("Initialisation du serveur .... \n")

	mux.Handle("/metrics", promhttp.Handler())

	log.Printf("lancement du serveur .... \n")
	if err := http.ListenAndServe(":9091", mux); err != nil {
		log.Fatalf("Erreur du lancement du serveur: \n%v", err)
	}
}
