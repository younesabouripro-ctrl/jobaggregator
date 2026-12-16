FROM golang:1.26-alpine
WORKDIR /app
COPY go.mod ./
RUN go mod download
COPY . .
RUN go build -o main .
EXPOSE 9091 9090 3000
CMD ["./main"]
#ajouter autorisation de lire stats d'autre conteneur