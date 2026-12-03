"""A small, database-free explorable explanation of Ptolemy's theorem."""
import os
from flask import Flask, render_template, send_from_directory

app = Flask(__name__)

PROOF = [
    dict(title='Start with the circle.', text='A, B, C and D lie on a circle, in that order. Join the diagonals AC and BD. We want to split AC into two pieces, one for each side product.', reason='A cyclic quadrilateral has four distinct vertices on one circle. Their circular order makes it convex.', equation='AC · BD = AB · CD + AD · BC'),
    dict(title='Make one clever cut.', text='Inside angle ABC, draw the ray BK so that ∠ABK = ∠DBC. Let K be its intersection with AC.', reason='BD lies inside ∠ABC, so 0 < ∠DBC < ∠ABC. The copied ray lies inside triangle ABC and meets the interior of AC.', equation='∠ABK = ∠DBC'),
    dict(title='Find the matching angles.', text='Because K lies on AC, ∠BAK = ∠BAC. And ∠BAC = ∠BDC: both angles stand on the same arc BC.', reason='Angles at the circumference standing on the same arc are equal. Together with the copied angle, this gives two matching angle pairs.', equation='∠BAK = ∠BDC'),
    dict(title='The first product appears.', text='Triangles ABK and DBC are similar by AA. The matching vertices are A ↔ D, B ↔ B, K ↔ C. Match their corresponding sides and cross-multiply.', reason='AA means two equal angle pairs. AB corresponds to DB, and AK corresponds to DC, so AB / DB = AK / DC.', equation='AK · BD = AB · CD'),
    dict(title='Now match the other pair.', text='Subtract ∠ABK = ∠DBC from ∠ABC to get ∠KBC = ∠ABD. Also ∠BDA = ∠BCA = ∠BCK, since both stand on arc BA and K lies on AC.', reason='Subtracting equal angles from the same angle leaves equal angles. Using subtraction works even when the rays BK and BD change order.', equation='∠ABD = ∠KBC;  ∠BDA = ∠BCK'),
    dict(title='The second product follows.', text='Triangles ABD and KBC are similar by AA. The matching vertices are A ↔ K, B ↔ B, D ↔ C. Their corresponding sides give BD / BC = AD / KC.', reason='BD corresponds to BC; AD corresponds to KC. Cross-multiplying this proportion gives the second product.', equation='KC · BD = AD · BC'),
    dict(title='Two pieces. One theorem.', text='Add the two product equations. Factor out BD. Since K is inside AC, AK + KC = AC. The two pieces join to give the whole diagonal.', reason='AK · BD + KC · BD = (AK + KC) · BD = AC · BD. Every term now has its place. Q.E.D.', equation='AC · BD = AB · CD + AD · BC'),
]

@app.get('/')
def home():
    return render_template('museum.html', page='museum',
        title='Ptolemy’s Theorem · four points on one circle',
        description='Ptolemy’s Theorem for the Grade 12 “Prove It!” entry G12-4: multiply the diagonals of a cyclic quadrilateral and compare with the two opposite-side products added. Drag the pins, predict, prove, and test what happens off the circle.',
        proof=PROOF)

@app.get('/story')
def story():
    return render_template('home.html', page='story',
        title='The story · Ptolemy’s theorem',
        description='The story of Ptolemy’s theorem: the cyclic-quadrilateral product identity, the Rectangle Bridge, three worked examples with diagrams and hidden solutions, and a derivation of sin(α+β) from chords, with a one-minute narrated film.',
        proof=PROOF)

@app.get('/playground')
def playground():
    return render_template('playground.html', page='playground',
        title='The geometry playground · Ptolemy’s theorem',
        description='A hands-on geometry playground for Ptolemy’s theorem: drag four points, try presets, unlock them off the circle, and record experiments in the discovery notebook.',
        proof=PROOF)

@app.get('/proof')
def proof():
    return render_template('proof.html', page='proof',
        title='The proof, step by step · Ptolemy’s theorem',
        description='A seven-step proof of Ptolemy’s theorem: the circle’s equal angles, the point K chosen to make similar triangles, the two products, where the circle is really needed, and the converse off the circle.',
        proof=PROOF)

@app.get('/quiz')
def quiz():
    return render_template('quiz.html', page='quiz',
        title='Practice · Ptolemy’s theorem',
        description='Practise Ptolemy’s theorem with fresh numerical problems, eight reasoning checks, and a formula-hidden final explanation challenge.')

@app.get('/cheatsheet')
def cheatsheet():
    return render_template('cheatsheet.html', page='cheatsheet',
        title='Memory card · Ptolemy’s theorem',
        description='A one-page printable memory card for Ptolemy’s theorem: the statement, a labelled figure, the proof in seven moves, the off-circle inequality, and the sine addition formula.',
        proof=PROOF)

@app.get('/sw.js')
def service_worker():
    response = send_from_directory(app.static_folder, 'sw.js', mimetype='application/javascript')
    response.headers['Cache-Control'] = 'no-cache'
    return response

if __name__ == '__main__':
    app.run(host=os.environ.get('HOST', '127.0.0.1'), port=int(os.environ.get('PORT', '9001')), debug=False)
