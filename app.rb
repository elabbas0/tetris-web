require 'sinatra'

set :port, 4567
set :bind, '0.0.0.0'
set :public_folder, File.dirname(__FILE__) + '/public'

configure do
  puts "\n" + "="*50
  puts "🎮 Tetris Server Starting..."
  puts "📍 Visit: http://localhost:#{settings.port}"
  puts "="*50 + "\n"
end

get '/' do
  send_file File.join(settings.public_folder, 'index.html')
end

