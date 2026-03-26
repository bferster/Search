import winsound

def play_chime():
    try:
        # Standard system sound
        winsound.MessageBeep(winsound.MB_OK)
    except Exception as e:
        print(f"Error playing sound: {e}")

if __name__ == "__main__":
    play_chime()
