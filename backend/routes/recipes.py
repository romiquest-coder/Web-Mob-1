import os
import httpx
from fastapi import APIRouter, Query

router = APIRouter()

SPOONACULAR_KEY = os.environ.get('SPOONACULAR_API_KEY', '')
SPOONACULAR_BASE = 'https://api.spoonacular.com'

@router.get("/search")
async def search_recipes(query: str = Query(...), number: int = Query(3, le=10)):
    url = f"{SPOONACULAR_BASE}/recipes/complexSearch"
    params = {
        "query": query,
        "number": number,
        "apiKey": SPOONACULAR_KEY,
        "addRecipeInformation": True,
        "fillIngredients": True,
    }
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(url, params=params)
        if res.status_code != 200:
            return {"results": [], "error": "Spoonacular API error"}
        data = res.json()
    results = []
    for r in data.get("results", []):
        results.append({
            "id": r.get("id"),
            "title": r.get("title"),
            "image": r.get("image"),
            "sourceUrl": r.get("sourceUrl"),
            "readyInMinutes": r.get("readyInMinutes"),
            "servings": r.get("servings"),
            "summary": (r.get("summary") or "")[:200],
        })
    return {"results": results}

@router.get("/ingredients")
async def get_ingredients(recipe_id: int = Query(...)):
    url = f"{SPOONACULAR_BASE}/recipes/{recipe_id}/ingredientWidget.json"
    params = {"apiKey": SPOONACULAR_KEY}
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(url, params=params)
        if res.status_code != 200:
            return {"ingredients": []}
        data = res.json()
    ingredients = []
    for ing in data.get("ingredients", []):
        amt = ing.get("amount", {})
        ingredients.append({
            "name": ing.get("name"),
            "amount": f"{amt.get('metric', {}).get('value', '')} {amt.get('metric', {}).get('unit', '')}".strip(),
        })
    return {"ingredients": ingredients}
