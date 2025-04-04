# FlowdeskTest

Exchange services maintain books in redis sorted set, and stream price data to price service.

docker-compose up -d
Then ping /api/v1/price?details=true

(e.g. http://localhost:3000/api/v1/price?details=true)

#stress-test:
cd stress-test
npm install
node stress-test.js

#resilience test:
cd scripts
chmod +x ./resilience-test.sh 
./resilience-test.sh  
#todo:
 - Complete K8s and Tilt setup
 - Build Monitoring (Grafana, Prometheus)
 - unit and integration tests