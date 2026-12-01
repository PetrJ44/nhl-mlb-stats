import json
import time
from pathlib import Path
from urllib.request import urlopen, Request

API = "https://statsapi.mlb.com"
SEASONS = [2025, 2026]

OUTPUT = (
    Path(__file__).resolve().parents[1]
    / "data" / "mlb.json"
)


def get_json(url):
    for attempt in range(5):
        try:
            request = Request(
                url,
                headers={"User-Agent": "MLB Stats"}
            )
            with urlopen(request, timeout=60) as response:
                return json.load(response)
        except Exception:
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)


def get_starter(feed, side):
    box = feed["liveData"]["boxscore"]["teams"][side]
    pitchers = box["pitchers"]

    if not pitchers:
        raise ValueError("Missing starting pitcher")

    pitcher_id = pitchers[0]
    player = box["players"][f"ID{pitcher_id}"]

    return {
        "id": pitcher_id,
        "name": player["person"]["fullName"]
    }


games = []

for season in SEASONS:
    print(f"Downloading season {season}", flush=True)

    schedule = get_json(
        f"{API}/api/v1/schedule"
        f"?sportId=1&season={season}&gameType=R"
    )

    seen = set()

    for day in schedule["dates"]:
        for game in day["games"]:

            if game["status"]["abstractGameState"] != "Final":
                continue

            game_id = game["gamePk"]

            if game_id in seen:
                continue

            feed = get_json(
                f"{API}/api/v1.1/game/{game_id}/feed/live"
            )

            linescore = feed["liveData"]["linescore"]
            first = next(
                i for i in linescore["innings"]
                if i["num"] == 1
            )

            home_first = first["home"]["runs"]
            away_first = first["away"]["runs"]

            home = game["teams"]["home"]["team"]
            away = game["teams"]["away"]["team"]

            games.append({
                "game_id": game_id,
                "season": season,
                "date": game["officialDate"],
                "home_team_id": home["id"],
                "home_team": home["name"],
                "away_team_id": away["id"],
                "away_team": away["name"],
                "home_pitcher": get_starter(feed, "home"),
                "away_pitcher": get_starter(feed, "away"),
                "home_first_inning_runs": home_first,
                "away_first_inning_runs": away_first,
                "home_total_runs": linescore["teams"]["home"]["runs"],
                "away_total_runs": linescore["teams"]["away"]["runs"],
                "home_scored_first_inning": home_first > 0,
                "away_scored_first_inning": away_first > 0,
                "nrfi": home_first + away_first == 0
            })

            seen.add(game_id)

            if len(seen) % 100 == 0:
                print(
                    f"{season}: {len(seen)} games",
                    flush=True
                )

            time.sleep(0.15)

    print(
        f"Season {season}: {len(seen)} games completed",
        flush=True
    )

games.sort(key=lambda g: (g["date"], g["game_id"]))

OUTPUT.parent.mkdir(parents=True, exist_ok=True)

with OUTPUT.open("w", encoding="utf-8") as file:
    json.dump(
        games,
        file,
        ensure_ascii=False,
        indent=2
    )

print(f"Saved {len(games)} games to {OUTPUT}", flush=True)
