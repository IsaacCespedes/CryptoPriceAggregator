// stress-test.js
const { exec } = require("child_process");
const axios = require("axios");
const util = require("util");
const execPromise = util.promisify(exec);

const API_URL = "http://localhost:3000/api/v1/price";
const METRICS_URL = "http://localhost:8084/metrics";
const TEST_DURATION_SECONDS = 60;

async function runStressTest() {
  console.log("=== CRYPTO PRICE INDEX STRESS TEST ===");
  console.log(`Starting stress test for ${TEST_DURATION_SECONDS} seconds...`);

  try {
    // 1. Basic availability check
    console.log("\n1. Checking API availability...");
    const response = await axios.get(API_URL);
    console.log(`API is available. Current price: ${response.data.data.price}`);

    // 2. Light load test (50 requests per second)
    console.log("\n2. Running light load test (50 req/sec)...");
    await runAbTest(50, 10);
    // await checkMetrics();

    // 3. Medium load test (200 requests per second)
    console.log("\n3. Running medium load test (200 req/sec)...");
    await runAbTest(200, 20);
    // await checkMetrics();

    // 4. Heavy load test (500 requests per second)
    console.log("\n4. Running heavy load test (500 req/sec)...");
    await runAbTest(500, 30);
    // await checkMetrics();

    // 5. Spike test (1000 requests per second)
    console.log("\n5. Running spike test (1000 req/sec)...");
    await runAbTest(1000, 10);
    // await checkMetrics();

    // 6. Check service recovery
    console.log("\n6. Checking service recovery after load...");
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const recoveryResponse = await axios.get(API_URL);
    console.log(
      `Service recovered. Current price: ${recoveryResponse.data.data.price}`
    );

    console.log("\n=== STRESS TEST COMPLETED SUCCESSFULLY ===");
  } catch (error) {
    console.error("\n=== STRESS TEST FAILED ===");
    console.error(error);
    process.exit(1);
  }
}

async function runAbTest(requestsPerSecond, durationSeconds) {
  const concurrency = Math.min(requestsPerSecond, 100); // Keep concurrency reasonable
  const requests = requestsPerSecond * durationSeconds;

  console.log(
    `   Running Apache Benchmark with ${requestsPerSecond} req/sec for ${durationSeconds} seconds...`
  );

  try {
    const { stdout } = await execPromise(
      `ab -n ${requests} -c ${concurrency} -q ${API_URL}`
    );

    // Extract and log relevant metrics
    const rpsMatch = stdout.match(/Requests per second:\s+(\d+\.\d+)/);
    const timePerReqMatch = stdout.match(/Time per request:\s+(\d+\.\d+)/);
    const failedReqMatch = stdout.match(/Failed requests:\s+(\d+)/);

    console.log(
      `   Results: ${rpsMatch?.[1] || "N/A"} req/sec, ${
        timePerReqMatch?.[1] || "N/A"
      } ms/req, ${failedReqMatch?.[1] || "0"} failed requests`
    );

    return stdout;
  } catch (error) {
    console.error(`   Error during load test: ${error.message}`);
    throw error;
  }
}

async function checkMetrics() {
  try {
    const response = await axios.get(METRICS_URL);
    const metrics = response.data;

    // Extract interesting metrics
    const apiRequestsMatch = metrics.match(/api_requests_total\{[^}]+\} (\d+)/);
    const globalPriceCalcMatch = metrics.match(
      /global_price_calculations_total\{status="success"\} (\d+)/
    );
    const activeExchangesMatch = metrics.match(/active_exchanges (\d+)/);

    console.log("   Current Metrics:");
    console.log(`   - API Requests: ${apiRequestsMatch?.[1] || "N/A"}`);
    console.log(
      `   - Price Calculations: ${globalPriceCalcMatch?.[1] || "N/A"}`
    );
    console.log(`   - Active Exchanges: ${activeExchangesMatch?.[1] || "N/A"}`);
  } catch (error) {
    console.error(`   Error fetching metrics: ${error.message}`);
  }
}

runStressTest();
