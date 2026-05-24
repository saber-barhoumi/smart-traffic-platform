# Smart Traffic Platform - Guide de Déploiement et de Test

Ce guide explique comment lancer le projet, accéder aux différentes interfaces (GraphQL, Grafana, Prometheus) et tester les services mis à jour.

## 🚀 1. Lancement du Projet

Assurez-vous d'avoir Docker et Docker Compose installés sur votre machine.

1. Ouvrez un terminal (PowerShell ou Command Prompt).
2. Naviguez vers le dossier backend :
   ```powershell
   cd c:\Users\saber\Desktop\smart-traffic-platform\backend
   ```
3. Construisez et lancez tous les services en arrière-plan :
   ```powershell
   docker-compose up --build -d
   ```
   *Note : Le paramètre `--build` force la création des images multi-stages des services.*

Pour vérifier que tous les conteneurs fonctionnent correctement :
```powershell
docker-compose ps
```

---

## 🌐 2. Accès aux Interfaces et Endpoints

Une fois le projet démarré, voici les liens pour accéder à vos services :

### API Gateway (GraphQL Federation)
- **URL Principale :** [http://localhost:4000/graphql](http://localhost:4000/graphql)
- C'est le point d'entrée unique pour toutes les requêtes frontend. Il fédère les 5 sous-graphes.
- *Note : L'introspection est désactivée en mode "production". Assurez-vous d'être en environnement "development" si vous utilisez Apollo Studio Local.*

### Endpoints des Microservices Individuels
- Auth Service : [http://localhost:4001/graphql](http://localhost:4001/graphql)
- Vehicle Service : [http://localhost:4002/graphql](http://localhost:4002/graphql)
- Traffic Service : [http://localhost:4003/graphql](http://localhost:4003/graphql)
- Incident Service : [http://localhost:4004/graphql](http://localhost:4004/graphql)
- Notification Service : [http://localhost:4005/graphql](http://localhost:4005/graphql)

### Observabilité et Monitoring
- **Prometheus** (Métriques brutes) : [http://localhost:9090](http://localhost:9090)
- **Grafana** (Tableaux de bord) : [http://localhost:3001](http://localhost:3001)
  - **Identifiant :** `admin`
  - **Mot de passe :** `admin` (ou celui défini dans votre `.env` sous `GRAFANA_PASSWORD`)

---

## 🧪 3. Comment Tester le Système

Voici un flux de test complet pour valider les nouvelles fonctionnalités de sécurité, de cache et de transactions.

### A. Tester l'Authentification et la Sécurité (JWT)
1. Allez sur le Gateway [http://localhost:4000/graphql](http://localhost:4000/graphql).
2. Exécutez une mutation pour vous connecter (le compte admin `admin@smarttraffic.tn` / `admin123` est créé automatiquement par `auth-service` au démarrage) :
   ```graphql
   mutation {
     login(input: { email: "admin@smarttraffic.tn", password: "admin123" }) {
       token
       user {
         id
         role
       }
     }
   }
   ```
3. Copiez le `token` retourné. 
4. Configurez les **HTTP Headers** dans votre client GraphQL pour inclure le token de manière cryptographiquement sécurisée :
   ```json
   {
     "Authorization": "Bearer VOTRE_TOKEN_ICI"
   }
   ```

### B. Tester le Cache Redis
1. Envoyez plusieurs requêtes successives nécessitant une authentification (ex: création de véhicules ou récupération d'incidents).
2. Le `auth-service` ne sera sollicité que lors de la première requête. Pour les requêtes suivantes dans les 5 minutes, le système utilisera le cache Redis pour une validation ultra-rapide sans surcharge réseau (élimination du problème N+1).

### C. Tester les Transactions (Incident Service)
1. Créez un incident :
   ```graphql
   mutation {
     declareIncident(input: {
       title: "Accident sur A1",
       type: ACCIDENT,
       latitude: 36.8065,
       longitude: 10.1815,
       severity: HIGH
     }) {
       id
       status
     }
   }
   ```
2. Le système utilise maintenant une transaction `Sequelize`. Si la création dans la base de données échoue pour une raison quelconque, la transaction est annulée proprement (rollback) et aucune notification asynchrone fantôme n'est envoyée.

### D. Visualiser les Métriques (Grafana)
1. Accédez à [http://localhost:3001](http://localhost:3001) et connectez-vous.
2. Allez dans **Connections** > **Data Sources** > **Add data source** > Choisissez **Prometheus**.
3. Dans l'URL de la source de données, entrez `http://prometheus:9090` et sauvegardez.
4. Créez un nouveau tableau de bord et utilisez l'explorateur de métriques pour voir les données HTTP, l'utilisation CPU/RAM de Node.js, et la latence des résolveurs du Gateway (grâce à `prom-client`).

## 🧹 4. Arrêt et Nettoyage

Pour arrêter proprement les serveurs et conserver les données (bases de données MySQL, Redis, Grafana) :
```powershell
docker-compose stop
```

Pour tout supprimer (y compris les volumes de données et réinitialiser complètement le système) :
```powershell
docker-compose down -v
```
