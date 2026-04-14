from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    api_base_url: str = "http://localhost:4000"
    internal_api_key: str = "change_me"
    scraper_api_key: str = "change_me"
    scrape_interval_minutes: int = 10
    seed_on_startup: bool = True
    enable_scheduler: bool = True

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
