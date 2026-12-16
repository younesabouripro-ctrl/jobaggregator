package main

import (
	"log"
	"time"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/shirou/gopsutil/mem"
	"github.com/shirou/gopsutil/v3/cpu"
	"github.com/shirou/gopsutil/v3/load"
)

func CPULoad(metrics *prometheus.GaugeVec) {
	for {
		l, err := load.Avg()
		if err != nil {
			log.Fatalf("Erreur de récuperation des processus en cours... %v\n", err)
		}
		coeurs, err := cpu.Counts(true)
		if err != nil {
			log.Fatalf("Erreur de récuperation des coeurs ... %v\n", err)
		}

		chargeCpu := l.Load1 / float64(coeurs)

		metrics.WithLabelValues("+9").Set(chargeCpu)

		time.Sleep(time.Second * time.Duration(30))
	}
}

func RAMUsed(metrics *prometheus.GaugeVec) {
	for {
		ram, err := mem.VirtualMemory()
		if err != nil {
			log.Fatalf("Erreur de récuperation de la mémoire vive(RAM)... %v\n", err)
		}

		metrics.WithLabelValues("+90").Set(ram.UsedPercent)

		time.Sleep(time.Second * time.Duration(15))
	}
}
