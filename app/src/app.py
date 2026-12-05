from flask import Flask,render_template,Response
from fornecer_evento_fogo import fornecerEvento
app=Flask(__name__)

@app.route("/api/eventos")
def eventos():
    return fornecerEvento()





if __name__ == "__main__":
    app.run()