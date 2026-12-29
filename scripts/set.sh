sudo nginx -T | grep -n "server_name\|root"
sudo chmod -R a+rX $WEBROOT

sudo nginx -t
sudo systemctl restart nginx  