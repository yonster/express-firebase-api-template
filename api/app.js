const express = require('express')
const app = express()
const port = 3000

app.get('/', (req, res) => {
    res.send('Hello World!')
})
app.get('/documents', (req, res) => {
    res.send('List of Documents!')
})
app.get('/documents/:id', (req, res) => {
    res.send(req.params.id)
})

app.post('/documents', (req, res) => {

});

app.delete('/documents/:id', (req, res) => {

});

app.put('/documents/:id', (req, res) => {

});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})
