import os
import cv2
import numpy as np
import networkx as nx
from PIL import Image
import io
import json
import base64
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

# --- AI and ML Imports ---
from ai import explain_in_simple_terms
from ml_model import KolamGNN
import torch
from torch_geometric.data import Data

# --- FIX: Force Matplotlib to use a non-GUI backend ---
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

# --- Initialize Flask App ---
app = Flask(__name__)
CORS(app)

# --- CORRECTED MODEL LOADING SECTION ---
MODEL_PATH = 'kolam_gnn_model_from_images.pth'
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
gnn_model = KolamGNN().to(device)

# Load the entire saved dictionary
checkpoint = torch.load(MODEL_PATH, map_location=device)

# **THE FIX:** Explicitly load the state dictionary from the 'model_state_dict' key if it exists
if 'model_state_dict' in checkpoint:
    gnn_model.load_state_dict(checkpoint['model_state_dict'])
else:
    gnn_model.load_state_dict(checkpoint)

gnn_model.eval() # Set the model to evaluation mode
print(f"✅ GNN model '{MODEL_PATH}' loaded successfully on {device}!")
# --- END OF CORRECTED SECTION ---


# --- GNN Prediction Function ---
def predict_graph_properties(G):
    if G.number_of_nodes() == 0:
        return "Not enough data for GNN prediction."

    edge_index = torch.tensor(list(G.edges), dtype=torch.long).t().contiguous()
    x = torch.randn(G.number_of_nodes(), 1)
    graph_data = Data(x=x, edge_index=edge_index).to(device)

    with torch.no_grad():
        out = gnn_model(graph_data)
        pred = out.argmax(dim=1).item()

    class_map = {
        0: "AI Prediction: Closed Loop (Eulerian Circuit)",
        1: "AI Prediction: Open Stroke (Eulerian Path)",
        2: "AI Prediction: Multiple Strokes (Not Eulerian)"
    }
    return class_map.get(pred, "Unknown Prediction")


# --- Kolam Analysis and other functions ---
def detect_dots_opencv(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.medianBlur(gray, 5)
    circles = cv2.HoughCircles(
        gray, cv2.HOUGH_GRADIENT, dp=1.2, minDist=20,
        param1=50, param2=30, minRadius=5, maxRadius=30
    )
    dots = []
    if circles is not None:
        circles = np.around(circles[0, :]).astype(int)
        for (x, y, r) in circles:
            dots.append((int(x), int(y)))
    return dots

def build_graph_knn(dots, k_neighbors=2):
    G = nx.Graph()
    for i, (x, y) in enumerate(dots):
        G.add_node(i, pos=(x, y))
    for i, (xi, yi) in enumerate(dots):
        distances = []
        for j, (xj, yj) in enumerate(dots):
            if i == j: continue
            dist = np.sqrt((xi - xj) ** 2 + (yi - yj) ** 2)
            distances.append((dist, j))
        distances.sort()
        for _, neighbor in distances[:k_neighbors]:
            G.add_edge(i, neighbor)
    return G

def build_graph_threshold(dots, max_dist=80):
    G = nx.Graph()
    for i, (xi, yi) in enumerate(dots):
        G.add_node(i, pos=(xi, yi))
    for j, (xj, yj) in enumerate(dots):
        if i != j:
            dist = np.sqrt((xi - xj) ** 2 + (yi - yj) ** 2)
            if dist <= max_dist:
                G.add_edge(i, j)
    return G

def kolam_code(dots, G):
    xs = [x for (x, y) in dots]
    ys = [y for (x, y) in dots]
    if not xs or not ys: return {}
    unique_x = len(set([round(x / 30) for x in xs]))
    unique_y = len(set([round(y / 30) for y in ys]))
    grid_size = f"{unique_x} x {unique_y}"
    center_x = (max(xs) + min(xs)) / 2
    center_y = (max(ys) + min(ys)) / 2
    symmetry_x = all(any(abs((2 * center_x - x) - x2) < 5 for x2 in xs) for x in xs)
    symmetry_y = all(any(abs((2 * center_y - y) - y2) < 5 for y2 in ys) for y in ys)
    if symmetry_x and symmetry_y: symmetry = "Bilateral (horizontal + vertical)"
    elif symmetry_x: symmetry = "Vertical symmetry"
    elif symmetry_y: symmetry = "Horizontal symmetry"
    else: symmetry = "Asymmetric / Free-form"
    odd_degree_nodes = [n for n, d in G.degree() if d % 2 != 0]
    if len(odd_degree_nodes) == 0: stroke_rule = "Rule-Based: Closed Loop"
    elif len(odd_degree_nodes) == 2: stroke_rule = "Rule-Based: Open Stroke"
    else: stroke_rule = "Rule-Based: Multiple Strokes"
    if abs(unique_x - unique_y) <= 1: grid_type = "Square Grid (Kolam)"
    elif unique_x <= 3 or unique_y <= 3: grid_type = "Radial / Concentric Grid (Rangoli)"
    else: grid_type = "Free-form Grid"
    return {"Grid Size": grid_size, "Symmetry": symmetry, "Stroke Rule": stroke_rule, "Grid Type": grid_type}

def validate_kolam(dots, G):
    validation = {}
    is_planar = nx.check_planarity(G)[0]
    validation["All Dots Covered"] = len(G.nodes) == len(dots) and nx.is_connected(G)
    odd_nodes = [n for n, d in G.degree() if d % 2 != 0]
    validation["Loop Closure"] = len(odd_nodes) == 0
    validation["No Overlaps"] = is_planar
    return validation

def auto_build_valid_graph(dots):
    G = build_graph_knn(dots, k_neighbors=2)
    val = validate_kolam(dots, G)
    if all(val.values()): return G, val
    for dist in [60, 80, 100]:
        G = build_graph_threshold(dots, max_dist=dist)
        val = validate_kolam(dots, G)
        if all(val.values()): return G, val
    return G, val # Return the last attempt

def draw_graph(dots, G):
    fig, ax = plt.subplots(figsize=(6, 6))
    xs = [x for (x, y) in dots]
    ys = [y for (x, y) in dots]
    ax.scatter(xs, ys, c="red", s=50, zorder=2)
    for (i, j) in G.edges():
        xi, yi = dots[i]
        xj, yj = dots[j]
        ax.plot([xi, xj], [yi, yj], "b-", linewidth=1.5, zorder=1)
    ax.set_aspect("equal")
    ax.axis("off")
    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight", pad_inches=0.1)
    buf.seek(0)
    plt.close(fig)
    return buf

# --- API Endpoints ---
@app.route("/api/gallery-images")
def get_gallery_images():
    """Scans the gallery folder and returns a list of image filenames."""
    gallery_path = os.path.join(app.static_folder, 'gallery')
    if not os.path.exists(gallery_path):
        return jsonify({"error": "Gallery folder not found"}), 404
    try:
        image_files = [f for f in os.listdir(gallery_path) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.gif'))]
        return jsonify(image_files)
    except Exception as e:
        print(f"Error reading gallery folder: {e}")
        return jsonify({"error": "Could not read gallery images"}), 500

@app.route("/api/analyze-kolam", methods=["POST"])
def analyze_kolam():
    try:
        data = request.json
        if 'image' not in data:
            return jsonify({"error": "No image data found"}), 400

        image_data = data['image'].split(',')[1]
        decoded_image = base64.b64decode(image_data)
        np_arr = np.frombuffer(decoded_image, np.uint8)
        image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        dots = detect_dots_opencv(image)
        if len(dots) < 2:
            return jsonify({"error": "Could not detect enough dots"}), 400

        G, validation_results = auto_build_valid_graph(dots)
        kolam_grammar = kolam_code(dots, G)
        
        gnn_prediction = predict_graph_properties(G)
        kolam_grammar["GNN_Prediction"] = gnn_prediction
        
        recreated_image_buf = draw_graph(dots, G)
        recreated_image_base64 = base64.b64encode(recreated_image_buf.getvalue()).decode('utf-8')

        response_data = {
            "kolamCode": kolam_grammar,
            "validationChecks": [{"name": k, "passed": v} for k, v in validation_results.items()],
            "recreatedKolamImage": f"data:image/png;base64,{recreated_image_base64}"
        }
        return jsonify(response_data)

    except Exception as e:
        print(f"Error during analysis: {e}")
        return jsonify({"error": "An error occurred on the server"}), 500

@app.route("/api/explain-kolam", methods=["POST"])
def explain_kolam_endpoint():
    try:
        data = request.json
        if 'kolamCode' not in data:
            return jsonify({"error": "No Kolam code data provided"}), 400

        kolam_grammar = data['kolamCode']
        explanation = explain_in_simple_terms(kolam_grammar)
        return jsonify({"explanation": explanation})

    except Exception as e:
        print(f"Error during explanation: {e}")
        return jsonify({"error": "An error occurred on the server"}), 500

# --- Routes to Serve Frontend Pages ---
@app.route("/")
def index():
    return render_template("index.html")

@app.route("/gallery")
def gallery():
    return render_template("gallery.html")

@app.route("/learn")
def learn():
    return render_template("learn.html")

@app.route("/puzzle")
def puzzle():
    return render_template("puzzle.html")

if __name__ == "__main__":
     app.run(host="0.0.0.0", port=5000, debug=False)