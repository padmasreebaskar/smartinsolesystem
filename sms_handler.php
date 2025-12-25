<?php
// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Handle different actions
$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($action === 'status') {
    // Return status information
    echo json_encode([
        'status' => 'active',
        'timestamp' => date('Y-m-d H:i:s'),
        'message' => 'SMS handler is working'
    ]);
    exit;
}

if ($action === 'logs') {
    // Display SMS logs
    $logFile = 'sms_log.txt';
    if (file_exists($logFile)) {
        $logs = file_get_contents($logFile);
        echo $logs;
    } else {
        echo "No logs found";
    }
    exit;
}

// Handle SMS sending
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get data from POST request
    $input = json_decode(file_get_contents('php://input'), true);
    $message = isset($input['message']) ? $input['message'] : '';
    
    // Use the simple SMS function you provided
    $result = sendSMS('9944931060', $message);
    
    // Return result
    echo json_encode([
        'success' => $result['success'],
        'message_sent' => $message,
        'error' => $result['error'] ?? null,
        'http_code' => $result['http_code'] ?? null
    ]);
    
    exit;
}

// Your simple SMS function
function sendSMS($mobile, $message) {
    // Validate inputs
    if (empty($mobile) || empty($message)) {
        return [
            'success' => false,
            'error' => 'Mobile number or message is empty',
            'debug_info' => ['mobile' => $mobile, 'message_length' => strlen($message)]
        ];
    }

    $apikey = '6555c521622c1';
    $sender = 'FSSMSS';
    $route = 'transsms';
    
    // URL encode message and create full message
    $full_message = "Dear customer your msg is " . $message . " Sent By FSMSG FSSMSS";
    $encoded_message = urlencode($full_message);
    
    // Create the API URL
    $url = "http://sms.creativepoint.in/api/push.json?"
         . "apikey=" . $apikey 
         . "&route=" . $route 
         . "&sender=" . $sender 
         . "&mobileno=" . $mobile 
         . "&text=" . $encoded_message;
    
    // Debug information array
    $debug_info = [
        'url_length' => strlen($url),
        'message_length' => strlen($full_message),
        'encoded_length' => strlen($encoded_message)
    ];
    
    // Initialize cURL with verbose debugging
    $ch = curl_init();
    
    // Create temp file for CURL debugging
    $verbose = fopen('php://temp', 'w+');
    
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_VERBOSE => true,
        CURLOPT_STDERR => $verbose
    ]);
    
    // Execute request
    $response = curl_exec($ch);
    $curl_error = curl_error($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    
    // Get verbose debug information
    rewind($verbose);
    $verbose_log = stream_get_contents($verbose);
    fclose($verbose);
    
    // Get additional curl debug info
    $debug_info['curl_info'] = curl_getinfo($ch);
    $debug_info['verbose_log'] = $verbose_log;
    
    curl_close($ch);
    
    // Log attempt with detailed information
    $log_message = date('Y-m-d H:i:s') . " - SMS Attempt\n"
                 . "Mobile: $mobile\n"
                 . "HTTP Code: $http_code\n"
                 . "cURL Error: " . ($curl_error ?: 'None') . "\n"
                 . "Response: " . ($response ?: 'No response') . "\n"
                 . "Debug Info: " . print_r($debug_info, true) . "\n"
                 . "------------------------\n";
    
    error_log($log_message, 3, __DIR__ . '/detailed_sms_log.txt');
    
    // Parse response if exists
    $response_data = null;
    if ($response) {
        $response_data = json_decode($response, true);
    }
    
    return [
        'success' => ($response !== false && $http_code == 200 && 
                     isset($response_data['status']) && $response_data['status'] == 'success'),
        'response' => $response_data,
        'error' => $curl_error,
        'http_code' => $http_code,
        'debug_info' => $debug_info
    ];
}

// Default response
echo json_encode([
    'success' => false,
    'error' => 'Invalid request'
]);
