#!/bin/bash

# ============================================================================
# Desktop Authentication Flow Test Script
# ============================================================================
# This script simulates a desktop app authentication flow by:
# 1. Starting a local HTTP server to receive the callback
# 2. Opening the browser to the auth page
# 3. Capturing the callback with tokens
# 4. Printing the received authentication data
# ============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
AUTH_URL="${AUTH_URL:-http://localhost:3000/auth/desktop}"
CALLBACK_PORT="${CALLBACK_PORT:-8888}"
STATE_TOKEN=""

# ============================================================================
# Functions
# ============================================================================

# Generate a random state token
generate_state() {
    if command -v openssl &> /dev/null; then
        echo $(openssl rand -hex 32)
    else
        echo $(cat /dev/urandom | LC_ALL=C tr -dc 'a-f0-9' | fold -w 64 | head -n 1)
    fi
}

# Print header
print_header() {
    echo ""
    echo -e "${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║                                                            ║${NC}"
    echo -e "${CYAN}║        Desktop Authentication Flow Test Script            ║${NC}"
    echo -e "${CYAN}║                                                            ║${NC}"
    echo -e "${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo ""
}

# Print step
print_step() {
    echo -e "${BLUE}▶${NC} $1"
}

# Print success
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Print error
print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Print warning
print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Print info
print_info() {
    echo -e "${CYAN}ℹ${NC} $1"
}

# Parse URL parameters
parse_url_params() {
    local url="$1"
    
    # Extract query string
    local query_string=$(echo "$url" | grep -o '?.*' | sed 's/?//')
    
    if [ -z "$query_string" ]; then
        echo ""
        return
    fi
    
    # Parse parameters
    echo "$query_string" | tr '&' '\n'
}

# URL decode
url_decode() {
    local url_encoded="${1//+/ }"
    printf '%b' "${url_encoded//%/\\x}"
}

# Start callback server
start_callback_server() {
    print_step "Starting local callback server on port $CALLBACK_PORT..."
    
    # Create a temporary file to store the callback data
    local callback_file=$(mktemp)
    
    # Start a simple HTTP server using netcat or Python
    if command -v nc &> /dev/null; then
        start_nc_server "$callback_file"
    elif command -v python3 &> /dev/null; then
        start_python_server "$callback_file"
    else
        print_error "Neither netcat (nc) nor Python 3 found. Cannot start callback server."
        exit 1
    fi
}

# Start netcat-based server
start_nc_server() {
    local callback_file="$1"
    
    print_success "Callback server started (using netcat)"
    print_info "Waiting for authentication callback..."
    echo ""
    
    # Listen for incoming connection
    while true; do
        # Read the HTTP request
        local request=$(echo -e "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<html><body><h1>Authentication Successful!</h1><p>You can close this window and return to the terminal.</p></body></html>" | nc -l $CALLBACK_PORT)
        
        # Extract the GET request line
        local get_line=$(echo "$request" | grep "^GET" | head -n 1)
        
        if [ ! -z "$get_line" ]; then
            # Extract the path and query string
            local path=$(echo "$get_line" | awk '{print $2}')
            
            # Save to file and break
            echo "$path" > "$callback_file"
            break
        fi
    done
    
    # Read the callback data
    local callback_url=$(cat "$callback_file")
    rm -f "$callback_file"
    
    # Process the callback
    process_callback "$callback_url"
}

# Start Python-based server
start_python_server() {
    local callback_file="$1"
    
    # Create a Python script for the callback server
    cat > /tmp/callback_server.py << 'PYTHON_SCRIPT'
import sys
from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.parse

callback_data = None

class CallbackHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        global callback_data
        callback_data = self.path
        
        # Send response
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.end_headers()
        
        html = """
        <html>
        <head>
            <title>Authentication Successful</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                }
                .container {
                    background: white;
                    padding: 40px;
                    border-radius: 10px;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.2);
                    text-align: center;
                }
                h1 { color: #667eea; }
                p { color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>✅ Authentication Successful!</h1>
                <p>You can close this window and return to the terminal.</p>
                <p style="font-size: 12px; margin-top: 20px;">Check your terminal for the authentication details.</p>
            </div>
        </body>
        </html>
        """
        
        self.wfile.write(html.encode())
        
        # Write callback data to file
        with open(sys.argv[1], 'w') as f:
            f.write(callback_data)
    
    def log_message(self, format, *args):
        # Suppress log messages
        pass

if __name__ == '__main__':
    port = int(sys.argv[2])
    server = HTTPServer(('localhost', port), CallbackHandler)
    server.handle_request()
PYTHON_SCRIPT
    
    print_success "Callback server started (using Python)"
    print_info "Waiting for authentication callback..."
    echo ""
    
    # Run the Python server
    python3 /tmp/callback_server.py "$callback_file" "$CALLBACK_PORT"
    
    # Read the callback data
    local callback_url=$(cat "$callback_file")
    rm -f "$callback_file"
    rm -f /tmp/callback_server.py
    
    # Process the callback
    process_callback "$callback_url"
}

# Process the callback
process_callback() {
    local callback_url="$1"
    
    echo ""
    echo -e "${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║              Authentication Callback Received              ║${NC}"
    echo -e "${CYAN}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    print_info "Raw callback URL:"
    echo -e "${YELLOW}$callback_url${NC}"
    echo ""
    
    # Parse the URL parameters
    local params=$(parse_url_params "$callback_url")
    
    if [ -z "$params" ]; then
        print_error "No parameters received in callback"
        exit 1
    fi
    
    # Extract and display parameters
    print_step "Parsing authentication data..."
    echo ""
    
    local access_token=""
    local refresh_token=""
    local expires_at=""
    local user_id=""
    local email=""
    local state=""
    local litellm_key=""

    while IFS='=' read -r key value; do
        # URL decode the value
        value=$(url_decode "$value")

        case "$key" in
            access_token)
                access_token="$value"
                ;;
            refresh_token)
                refresh_token="$value"
                ;;
            expires_at)
                expires_at="$value"
                ;;
            user_id)
                user_id="$value"
                ;;
            email)
                email="$value"
                ;;
            state)
                state="$value"
                ;;
            litellm_key)
                litellm_key="$value"
                ;;
        esac
    done <<< "$params"
    
    # Display the extracted data
    echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║              Authentication Data Received                  ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    if [ ! -z "$user_id" ]; then
        echo -e "${CYAN}User ID:${NC}"
        echo "  $user_id"
        echo ""
    fi
    
    if [ ! -z "$email" ]; then
        echo -e "${CYAN}Email:${NC}"
        echo "  $email"
        echo ""
    fi
    
    if [ ! -z "$access_token" ]; then
        echo -e "${CYAN}Access Token:${NC}"
        echo "  ${access_token:0:50}..."
        echo ""
    fi
    
    if [ ! -z "$refresh_token" ]; then
        echo -e "${CYAN}Refresh Token:${NC}"
        echo "  ${refresh_token:0:50}..."
        echo ""
    fi
    
    if [ ! -z "$expires_at" ]; then
        echo -e "${CYAN}Expires At:${NC}"
        echo "  $expires_at ($(date -r $expires_at 2>/dev/null || date -d @$expires_at 2>/dev/null || echo 'N/A'))"
        echo ""
    fi

    if [ ! -z "$litellm_key" ]; then
        echo -e "${CYAN}LiteLLM API Key:${NC}"
        echo "  ${litellm_key:0:20}...${litellm_key: -10}"
        echo ""
        print_success "LiteLLM API key provisioned successfully!"
        echo ""
    fi

    if [ ! -z "$state" ]; then
        echo -e "${CYAN}State Token:${NC}"
        echo "  $state"
        
        # Verify state
        if [ "$state" = "$STATE_TOKEN" ]; then
            print_success "State token verified (CSRF protection passed)"
        else
            print_error "State token mismatch! Possible CSRF attack."
        fi
        echo ""
    fi
    
    # Save to file
    local output_file="auth_tokens_$(date +%Y%m%d_%H%M%S).json"
    
    cat > "$output_file" << EOF
{
  "user_id": "$user_id",
  "email": "$email",
  "access_token": "$access_token",
  "refresh_token": "$refresh_token",
  "expires_at": "$expires_at",
  "litellm_key": "$litellm_key",
  "state": "$state",
  "received_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
    
    print_success "Authentication data saved to: $output_file"
    echo ""

    # Test the LiteLLM API key if provided
    if [ ! -z "$litellm_key" ]; then
        test_litellm_key "$litellm_key"
    fi

    # Summary
    echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                    Test Successful!                        ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    print_info "You can now use these tokens in your desktop application."
    if [ ! -z "$litellm_key" ]; then
        print_info "Use the LiteLLM API key to make AI model requests."
    fi
    echo ""
}

# Test LiteLLM API Key
test_litellm_key() {
    local api_key="$1"

    echo -e "${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║              Testing LiteLLM API Key                       ║${NC}"
    echo -e "${CYAN}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""

    print_step "Testing API key with a sample request..."
    echo ""

    # Get the LiteLLM base URL from env or use default
    local litellm_url="${LITELLM_API_BASE_URL:-https://litellm-production-e2c6.up.railway.app}"

    # Make a test request to LiteLLM
    local response=$(curl -s -w "\n%{http_code}" \
        -X POST "${litellm_url}/v1/chat/completions" \
        -H "Authorization: Bearer ${api_key}" \
        -H "Content-Type: application/json" \
        -d '{
            "model": "gpt-3.5-turbo",
            "messages": [{"role": "user", "content": "Say hello!"}],
            "max_tokens": 10
        }' 2>/dev/null)

    local http_code=$(echo "$response" | tail -n1)
    local body=$(echo "$response" | sed '$d')

    if [ "$http_code" = "200" ]; then
        print_success "API key is valid and working!"
        echo ""
        print_info "Response preview:"
        echo "$body" | head -c 200
        echo "..."
        echo ""
    elif [ "$http_code" = "401" ]; then
        print_error "API key authentication failed"
        echo ""
    elif [ "$http_code" = "403" ]; then
        print_error "API key does not have permission"
        echo ""
    elif [ "$http_code" = "429" ]; then
        print_warning "Rate limit exceeded or insufficient credits"
        echo ""
    else
        print_warning "API test returned HTTP $http_code"
        if [ ! -z "$body" ]; then
            echo ""
            print_info "Response:"
            echo "$body" | head -c 200
            echo "..."
        fi
        echo ""
    fi
}

# Open browser
open_browser() {
    local url="$1"
    
    print_step "Opening browser to authentication page..."
    echo ""
    print_info "URL: $url"
    echo ""
    
    # Detect OS and open browser
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        open "$url"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        if command -v xdg-open &> /dev/null; then
            xdg-open "$url"
        elif command -v gnome-open &> /dev/null; then
            gnome-open "$url"
        else
            print_warning "Could not detect browser. Please open this URL manually:"
            echo "  $url"
        fi
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
        # Windows
        start "$url"
    else
        print_warning "Could not detect OS. Please open this URL manually:"
        echo "  $url"
    fi
    
    print_success "Browser opened"
}

# ============================================================================
# Main Script
# ============================================================================

main() {
    print_header
    
    # Generate state token
    STATE_TOKEN=$(generate_state)
    print_step "Generated state token for CSRF protection"
    print_info "State: ${STATE_TOKEN:0:16}..."
    echo ""
    
    # Build auth URL with callback to localhost
    local callback_url="http://localhost:$CALLBACK_PORT/callback"
    local full_auth_url="${AUTH_URL}?state=${STATE_TOKEN}&return_url=${callback_url}"
    
    # Start callback server in background
    start_callback_server &
    local server_pid=$!
    
    # Wait a moment for server to start
    sleep 1
    
    # Open browser
    open_browser "$full_auth_url"
    
    # Wait for the server to finish
    wait $server_pid
}

# Run main function
main


