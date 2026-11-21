import math
import uuid
from typing import Any

# Exercise Bank structured by technology and level ranges (1-2, 3-4, 5-6, 7-8, 9-10)
EXERCISE_CATALOG: dict[str, list[dict[str, Any]]] = {
    "python": [
        {
            "id": "py_01",
            "level_min": 1.0,
            "level_max": 2.9,
            "category": "Basic Syntax & Formatting",
            "prompt": "Escribe una función `format_user_greeting(name: str, score: float) -> str` que retorne: 'Usuario: <NAME> | Nivel: <SCORE con 1 decimal>'.",
            "initialCode": "def format_user_greeting(name: str, score: float) -> str:\n    # Tu solución aquí\n    pass\n",
            "required_patterns": ["def format_user_greeting", "return", 'f"', "f'"],
        },
        {
            "id": "py_02",
            "level_min": 3.0,
            "level_max": 4.9,
            "category": "Control Flow & Pure Functions",
            "prompt": "Implementa una función pura `filter_even_squares(numbers: list[int]) -> list[int]` que filtre los números pares y retorne sus cuadrados ordenados ascendentemente sin mutar la lista original.",
            "initialCode": "def filter_even_squares(numbers: list[int]) -> list[int]:\n    # Filtra pares y eleva al cuadrado\n    pass\n",
            "required_patterns": [
                "def filter_even_squares",
                "return",
                "** 2",
                "% 2 == 0",
            ],
        },
        {
            "id": "py_03",
            "level_min": 5.0,
            "level_max": 6.9,
            "category": "Asynchronous Programming",
            "prompt": "Crea una corrutina `async def fetch_aggregated_metrics(task_ids: list[str])` que use `asyncio.gather` para simular la recolección concurrente de cada tarea.",
            "initialCode": "import asyncio\n\nasync def fetch_aggregated_metrics(task_ids: list[str]):\n    # Implementa concurrencia con asyncio.gather\n    pass\n",
            "required_patterns": [
                "async def fetch_aggregated_metrics",
                "asyncio.gather",
                "return",
            ],
        },
        {
            "id": "py_04",
            "level_min": 7.0,
            "level_max": 8.9,
            "category": "FastAPI Middleware & Dependency Injection",
            "prompt": "Implementa una dependencia FastAPI `async def verify_rate_limit(request: Request)` que verifique una cabecera 'X-Token' y arroje `HTTPException(401)` si está ausente.",
            "initialCode": "from fastapi import Request, HTTPException\n\nasync def verify_rate_limit(request: Request):\n    # Valida la cabecera X-Token\n    pass\n",
            "required_patterns": ["headers", "HTTPException", "401"],
        },
        {
            "id": "py_05",
            "level_min": 9.0,
            "level_max": 10.0,
            "category": "Advanced Architecture & Resilience",
            "prompt": "Diseña un patrón Circuit Breaker con estados (CLOSED, OPEN, HALF_OPEN) encapsulado en una clase `CircuitBreaker` con conteo de fallos y cooldown.",
            "initialCode": "class CircuitBreaker:\n    def __init__(self, failure_threshold: int = 3, recovery_time: float = 30.0):\n        # Inicializa estado y métricas\n        pass\n\n    def record_failure(self):\n        pass\n",
            "required_patterns": ["class CircuitBreaker", "failure_threshold", "state"],
        },
    ],
    "javascript": [
        {
            "id": "js_01",
            "level_min": 1.0,
            "level_max": 2.9,
            "category": "Syntax & Template Literals",
            "prompt": "Implementa una función `formatStatus(user, active)` que devuelva una cadena interpolada con el formato: `[USER]: Estado activo = [true/false]`.",
            "initialCode": "function formatStatus(user, active) {\n  // Tu código aquí\n}\n",
            "required_patterns": ["function formatStatus", "return", "`"],
        },
        {
            "id": "js_02",
            "level_min": 3.0,
            "level_max": 4.9,
            "category": "Array Methods & Higher-Order Functions",
            "prompt": "Implementa `getTopPerformers(students, minScore)` utilizando `.filter()` y `.sort()` para retornar a los mejores calificados de forma inmutable.",
            "initialCode": "function getTopPerformers(students, minScore) {\n  // Retorna estudiantes filtrados y ordenados desc\n}\n",
            "required_patterns": [".filter", "return"],
        },
        {
            "id": "js_03",
            "level_min": 5.0,
            "level_max": 6.9,
            "category": "Promises & Async/Await",
            "prompt": "Escribe `async function parallelExecution(urls)` que reciba una lista de URLs y ejecute solicitudes simultáneas con `Promise.allSettled()` manejando fallos individuales.",
            "initialCode": "async function parallelExecution(urls) {\n  // Ejecución paralela con Promise.allSettled\n}\n",
            "required_patterns": ["Promise.allSettled", "return"],
        },
        {
            "id": "js_04",
            "level_min": 7.0,
            "level_max": 8.9,
            "category": "Custom Event Handlers & Event Bus",
            "prompt": "Implementa un EventEmitter liviano con métodos `on(event, listener)`, `emit(event, data)` y `off(event, listener)` con soporte de múltiples listeners.",
            "initialCode": "class EventEmitter {\n  constructor() {\n    this.events = {};\n  }\n  on(event, listener) {}\n  emit(event, data) {}\n  off(event, listener) {}\n}\n",
            "required_patterns": ["class EventEmitter", "this.events", "emit"],
        },
        {
            "id": "js_05",
            "level_min": 9.0,
            "level_max": 10.0,
            "category": "Memory Leaks & Microtask Loop",
            "prompt": "Diseña un pool de Workers o despachador de tareas concurrentes con límite estricto de concurrencia `pLimit(concurrency)` usando colas asíncronas.",
            "initialCode": "function pLimit(concurrency) {\n  const queue = [];\n  let activeCount = 0;\n  // Despachador de concurrencia\n}\n",
            "required_patterns": ["queue", "concurrency"],
        },
    ],
}


def get_default_catalog_for(technology: str) -> list[dict[str, Any]]:
    norm = technology.lower().strip()
    if norm in EXERCISE_CATALOG:
        return EXERCISE_CATALOG[norm]
    return EXERCISE_CATALOG["python"]


async def generate_adaptive_exercise(
    technology: str,
    skill_score: float,
    flaws: list[Any],
) -> dict[str, Any]:
    """
    Selects or generates an exercise based on user skill score and spaced repetition flaws.
    """
    catalog = get_default_catalog_for(technology)

    # 1. Spaced Repetition Priority
    matching_flaw_exercise = None
    if flaws:
        oldest_flaw = flaws[0]
        for ex in catalog:
            if ex.get("category", "").lower() == oldest_flaw.category.lower():
                matching_flaw_exercise = ex
                break

    if matching_flaw_exercise:
        selected = matching_flaw_exercise
        prefix = f"[REFUERZO ESPACIADO - {oldest_flaw.category}] "
    else:
        # 2. Score Match (Level 1-10)
        candidates = [
            ex for ex in catalog if ex["level_min"] <= skill_score <= ex["level_max"]
        ]
        if not candidates:
            # Fallback to closest
            candidates = sorted(
                catalog, key=lambda x: abs(x["level_min"] - skill_score)
            )
        selected = candidates[0]
        prefix = ""

    return {
        "id": f"ex_{selected['id']}_{str(uuid.uuid4())[:6]}",
        "prompt": f"{prefix}{selected['prompt']}",
        "initialCode": selected["initialCode"],
        "difficulty": float(round(skill_score, 1)),
        "category": selected.get("category", "General Evaluation"),
    }


async def evaluate_user_solution(
    exercise_id: str,
    code: str | None,
    technology: str,
) -> dict[str, Any]:
    """
    Heuristic static verification for submitted solution.
    """
    if not code or len(code.strip()) < 10:
        return {
            "passed": False,
            "error_category": "Empty or Incomplete Implementation",
            "feedback": "La solución enviada está vacía o es demasiado breve. Debes proporcionar una implementación completa.",
        }

    # Verify basic Python syntax if python
    if "python" in technology.lower():
        try:
            compile(code, "<user_code>", "exec")
        except SyntaxError as e:
            return {
                "passed": False,
                "error_category": "Syntax Error",
                "feedback": f"Error de sintaxis en la línea {e.lineno}: {e.msg}. Revisa la indentación y dos puntos.",
            }

    # Find required patterns
    catalog = get_default_catalog_for(technology)
    matched_ex = None
    for ex in catalog:
        if ex["id"] in exercise_id:
            matched_ex = ex
            break

    if matched_ex and "required_patterns" in matched_ex:
        missing = [p for p in matched_ex["required_patterns"] if p not in code]
        if missing:
            return {
                "passed": False,
                "error_category": matched_ex.get("category", "Pattern Missing"),
                "feedback": f"Tu código compila, pero falta implementar elementos clave requeridos: {', '.join(missing)}.",
            }

    return {
        "passed": True,
        "error_category": "",
        "feedback": "¡Excelente trabajo! La solución es sintácticamente correcta y cumple con los requisitos del ejercicio.",
    }


def recalculate_elo_score(
    current_score: float,
    attempts: list[dict[str, Any]],
    k_factor: float = 0.5,
) -> float:
    """
    Modified Elo rating update formula:
    S_new = S_current + K * [ (sum(P_i) / N) - 1 / (1 + 10^((D_bar - S_current) / 4)) ]
    """
    if not attempts:
        return current_score

    n = len(attempts)
    passed_count = sum(1 for a in attempts if a.get("passed", False))
    p_avg = passed_count / n

    total_diff = sum(a.get("difficulty_level", current_score) for a in attempts)
    d_bar = total_diff / n

    exponent = (d_bar - current_score) / 4.0
    expected_score = 1.0 / (1.0 + math.pow(10, exponent))

    new_score = current_score + k_factor * (p_avg - expected_score)
    # Clamp to [1.0, 10.0]
    return float(round(max(1.0, min(10.0, new_score)), 2))
