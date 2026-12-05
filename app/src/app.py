from flask import Flask,render_template,Response
from fornecer_incendio import fornecerIncendio
app=Flask(__name__)

@app.route("/api/eventos")
def eventos():
    return fornecerIncendio()





if __name__ == "__main__":
    app.run()