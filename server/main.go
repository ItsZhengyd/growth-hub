package main

import (
	"log"
	"os"

	"github.com/growth-hub/server/internal/api"
	"github.com/growth-hub/server/internal/config"
	"github.com/growth-hub/server/internal/store"
)

func main() {
	cfg := config.Load()

	// 初始化存储层（内存实现，可替换为 Redis/MySQL）
	memStore := store.NewMemoryStore()

	// 初始化路由
	router := api.NewRouter(cfg, memStore)

	port := cfg.Port
	if port == "" {
		port = "8080"
	}

	log.Printf("[GrowthHub] Server starting on :%s", port)
	log.Printf("[GrowthHub] Environment: %s", cfg.Env)

	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
		os.Exit(1)
	}
}
