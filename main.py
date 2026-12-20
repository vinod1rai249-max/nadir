import uvicorn


def main():
    uvicorn.run("nadir_planner.api.main:app", host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
