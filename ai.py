import os
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables from a .env file
load_dotenv()
 
# Securely get the API key from environment variables
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Configure the API only if the key exists
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("⚠️  GEMINI_API_KEY environment variable not set.")

DEFAULT_MODEL = "gemini-2.5-flash"

def explain_in_simple_terms(explanation_dict):
    """
    Use Gemini to translate Kolam Code into a story-like explanation.
    """
    # Return an error message if the API key was not found
    if not GEMINI_API_KEY:
        return "Error: Gemini API key is not configured. Please set the GEMINI_API_KEY environment variable."

    # Prepare the prompt for the generative model
    prompt = f"""
    You are an expert in traditional Indian art forms, specializing in Kolam.
    A user has provided the following technical details about a Kolam design they analyzed:
    {explanation_dict}

    Please explain what these principles mean in a simple, engaging, and story-like manner.
    Describe the character and beauty of this specific Kolam based on the data.
    Assume you are talking to someone who appreciates art but has no technical knowledge of graph theory or geometry.
    """

    try:
        model = genai.GenerativeModel(DEFAULT_MODEL)
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        # Handle potential errors from the API call
        print(f"Error during Gemini API call: {e}")
        return "An error occurred while generating the explanation. Please check the server logs."
