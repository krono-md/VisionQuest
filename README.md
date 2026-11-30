## setup

```bash
cd client
npm install

cd ../server
npm install
```


## run

terminal 1
```bash
cd server
npm start
```
terminal 2
```bash
cd client
npm run dev
```

## Production build

```bash
cd client
npm run build

cd ../server
npm start
```

whole app runs from <http://localhost:4000>.

## config

Environment variables for the server: `PORT` (default `4000`), `MONGODB_URI`
(default `mongodb://127.0.0.1:27017`), and `MONGODB_DB`
